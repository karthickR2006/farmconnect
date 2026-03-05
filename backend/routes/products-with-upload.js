const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Product = require('../models/Product');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads/products');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp_farmerId_originalname
    const uniqueName = `${Date.now()}_${req.user.id}_${file.originalname}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  // Only allow image files
  const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// Upload product image
router.post('/upload', authenticateToken, authorizeRole('farmer'), upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided',
      });
    }

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      filename: req.file.filename,
      filepath: `/uploads/products/${req.file.filename}`,
      url: `http://localhost:5000/uploads/products/${req.file.filename}`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all products
router.get('/', async (req, res) => {
  try {
    const { category, search, farmerId } = req.query;
    let query = { isActive: true };

    if (category) query.category = category;
    if (search) query.name = { $regex: search, $options: 'i' };
    if (farmerId) query.farmer = farmerId;

    const products = await Product.find(query)
      .populate('farmer', 'name farmName location')
      .sort({ createdAt: -1 });

    // Add image URL to each product
    const productsWithUrls = products.map(product => ({
      ...product.toObject(),
      imageUrl: product.image ? `http://localhost:5000/uploads/products/${product.image}` : null,
    }));

    res.json({
      success: true,
      products: productsWithUrls,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('farmer', 'name farmName email phone location');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const productObj = product.toObject();
    productObj.imageUrl = product.image ? `http://localhost:5000/uploads/products/${product.image}` : null;

    res.json({
      success: true,
      product: productObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Create product (Farmer only)
router.post('/', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const { name, description, category, price, stock, unit, image, certification } = req.body;

    if (!name || !description || !category || !price || !stock || !unit || !image) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields including image filename',
      });
    }

    const product = await Product.create({
      name,
      description,
      category,
      price,
      stock,
      unit,
      image, // This should be the filename returned from /upload endpoint
      certification,
      farmer: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: {
        ...product.toObject(),
        imageUrl: `http://localhost:5000/uploads/products/${product.image}`,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Update product (Farmer only)
router.put('/:id', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Verify ownership
    if (product.farmer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this product',
      });
    }

    const { name, description, category, price, stock, unit, image, certification } = req.body;

    // If new image is provided and old one exists, delete old image
    if (image && image !== product.image) {
      const oldImagePath = path.join(uploadsDir, product.image);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        name: name || product.name,
        description: description || product.description,
        category: category || product.category,
        price: price || product.price,
        stock: stock || product.stock,
        unit: unit || product.unit,
        image: image || product.image,
        certification: certification || product.certification,
        updatedAt: new Date(),
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Product updated successfully',
      product: {
        ...product.toObject(),
        imageUrl: `http://localhost:5000/uploads/products/${product.image}`,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Delete product (Farmer only)
router.delete('/:id', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Verify ownership
    if (product.farmer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this product',
      });
    }

    // Delete image file
    if (product.image) {
      const imagePath = path.join(uploadsDir, product.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get farmer's products
router.get('/farmer/:farmerId', async (req, res) => {
  try {
    const products = await Product.find({ farmer: req.params.farmerId, isActive: true })
      .populate('farmer', 'name farmName location')
      .sort({ createdAt: -1 });

    const productsWithUrls = products.map(product => ({
      ...product.toObject(),
      imageUrl: product.image ? `http://localhost:5000/uploads/products/${product.image}` : null,
    }));

    res.json({
      success: true,
      products: productsWithUrls,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get categories
router.get('/categories/list', async (req, res) => {
  try {
    res.json({
      success: true,
      categories: ['vegetables', 'fruits', 'grains', 'dairy', 'organic', 'other'],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
