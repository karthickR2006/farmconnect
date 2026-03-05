import React, { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { toast, ToastContainer } from 'react-toastify';
import useTranslation from '../../hooks/useTranslation';

const AdminManagement = () => {
  const [farmers, setFarmers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deliveryForm, setDeliveryForm] = useState({});
  const { t } = useTranslation();

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsRes, ordersRes, customersRes, paymentsRes, complaintsRes] = await Promise.all([
        adminAPI.getProducts(),
        adminAPI.getOrders(),
        adminAPI.getUsers({ role: 'customer' }),
        adminAPI.getPayments(),
        adminAPI.getComplaints(),
      ]);

      let farmersData = [];
      try {
        const farmersRes = await adminAPI.getFarmers();
        farmersData = farmersRes.data.farmers || [];
      } catch (farmersErr) {
        const fallbackFarmersRes = await adminAPI.getUsers({ role: 'farmer' });
        farmersData = fallbackFarmersRes.data.users || [];
      }

      setFarmers(farmersData);
      setProducts(productsRes.data.products || []);
      setOrders(ordersRes.data.orders || []);
      setCustomers(customersRes.data.users || []);
      setPayments(paymentsRes.data.payments || []);
      setComplaints(complaintsRes.data.tickets || []);
    } catch (error) {
      toast.error(t('adminFailedLoadManagementData'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const approveFarmer = async (id) => {
    try {
      await adminAPI.approveFarmer(id);
      toast.success(t('adminFarmerApproved'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedApproveFarmer'));
    }
  };

  const deleteFarmer = async (id) => {
    try {
      await adminAPI.deleteFarmer(id);
      toast.success(t('adminFarmerDeactivated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedDeleteFarmer'));
    }
  };

  const rejectFarmer = async (id) => {
    try {
      await adminAPI.rejectFarmer(id);
      toast.success(t('adminFarmerRejected'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedRejectFarmer'));
    }
  };

  const editFarmer = async (farmer) => {
    const name = window.prompt(t('adminFarmerNamePrompt'), farmer.name || '');
    if (name === null) return;
    const phone = window.prompt(t('adminFarmerPhonePrompt'), farmer.phone || '');
    if (phone === null) return;
    const farmName = window.prompt(t('adminFarmNamePrompt'), farmer.farmName || '');
    if (farmName === null) return;

    try {
      await adminAPI.updateFarmer(farmer._id, { name, phone, farmName });
      toast.success(t('adminFarmerDetailsUpdated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdateFarmer'));
    }
  };

  const deleteProduct = async (id) => {
    try {
      await adminAPI.deleteProduct(id);
      toast.success(t('adminProductDeleted'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedDeleteProduct'));
    }
  };

  const editProduct = async (product) => {
    const newPrice = window.prompt(t('adminEnterNewPricePrompt'), product.price);
    if (newPrice === null) return;

    try {
      await adminAPI.updateProduct(product._id, { price: Number(newPrice) });
      toast.success(t('adminProductUpdated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdateProduct'));
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await adminAPI.updateOrderStatus(orderId, { status });
      toast.success(t('adminOrderStatusUpdated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdateOrderStatus'));
    }
  };

  const assignDelivery = async (orderId) => {
    const form = deliveryForm[orderId] || {};
    if (!form.partnerName || !form.partnerPhone) {
      toast.error(t('adminPartnerNamePhoneRequired'));
      return;
    }

    try {
      await adminAPI.assignDelivery(orderId, form);
      toast.success(t('adminDeliveryAssigned'));
      setDeliveryForm((prev) => ({ ...prev, [orderId]: {} }));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedAssignDelivery'));
    }
  };

  const toggleCustomerBlock = async (user) => {
    try {
      await adminAPI.updateUserStatus(user._id, { isActive: !user.isActive });
      toast.success(user.isActive ? t('adminCustomerBlocked') : t('adminCustomerUnblocked'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdateCustomer'));
    }
  };

  const updatePaymentStatus = async (paymentId, status) => {
    try {
      await adminAPI.updatePaymentStatus(paymentId, { status });
      toast.success(t('adminPaymentStatusUpdated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdatePayment'));
    }
  };

  const processFarmerPayout = async (paymentId) => {
    try {
      await adminAPI.processFarmerPayout(paymentId, {});
      toast.success(t('adminFarmerPayoutProcessed'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedProcessFarmerPayout'));
    }
  };

  const updateComplaintStatus = async (ticketId, status) => {
    try {
      await adminAPI.updateComplaintStatus(ticketId, { status });
      toast.success(t('adminComplaintStatusUpdated'));
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || t('adminFailedUpdateComplaint'));
    }
  };

  if (loading) {
    return <div className="p-8 text-xl">{t('adminLoadingManagement')}</div>;
  }

  const EmptyRow = () => (
    <div className="border rounded p-3 text-gray-600 bg-gray-50">{t('adminNoItemsFound')}</div>
  );

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <ToastContainer />
      <h1 className="text-3xl font-bold mb-6">{t('adminManagementTitle')}</h1>

      <section className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="text-xl font-semibold mb-3">{t('adminManageFarmers')} ({farmers.length})</h2>
        <div className="space-y-2">
          {farmers.length === 0 ? <EmptyRow /> : farmers.map((farmer) => (
            <div key={farmer._id} className="flex items-center justify-between border rounded p-3">
              <div>
                <p className="font-semibold">{farmer.name} ({farmer.email})</p>
                <p className="text-sm text-gray-600">{t('adminVerified')}: {farmer.isVerified ? t('adminYes') : t('adminNo')} | {t('adminActive')}: {farmer.isActive ? t('adminYes') : t('adminNo')}</p>
              </div>
              <div className="flex gap-2">
                <button className="bg-blue-600 text-white px-3 py-1 rounded" onClick={() => editFarmer(farmer)}>{t('edit')}</button>
                {!farmer.isVerified && (
                  <button className="bg-green-600 text-white px-3 py-1 rounded" onClick={() => approveFarmer(farmer._id)}>{t('adminApprove')}</button>
                )}
                <button className="bg-yellow-600 text-white px-3 py-1 rounded" onClick={() => rejectFarmer(farmer._id)}>{t('adminReject')}</button>
                <button className="bg-red-600 text-white px-3 py-1 rounded" onClick={() => deleteFarmer(farmer._id)}>{t('adminDelete')}</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="text-xl font-semibold mb-3">{t('adminManageProducts')} ({products.length})</h2>
        <div className="space-y-2">
          {products.length === 0 ? <EmptyRow /> : products.map((product) => (
            <div key={product._id} className="flex items-center justify-between border rounded p-3">
              <div>
                <p className="font-semibold">{product.name} - ₹{product.price}</p>
                <p className="text-sm text-gray-600">{t('stock')}: {product.stock} | {t('roleFarmer')}: {product.farmer?.name || t('adminNA')}</p>
              </div>
              <div className="flex gap-2">
                <button className="bg-blue-600 text-white px-3 py-1 rounded" onClick={() => editProduct(product)}>{t('edit')}</button>
                <button className="bg-red-600 text-white px-3 py-1 rounded" onClick={() => deleteProduct(product._id)}>{t('adminDelete')}</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="text-xl font-semibold mb-3">{t('adminManageOrders')} ({orders.length})</h2>
        <div className="space-y-3">
          {orders.length === 0 ? <EmptyRow /> : orders.map((order) => (
            <div key={order._id} className="border rounded p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{order.orderNumber} - {order.customer?.name || t('customer')}</p>
                  <p className="text-sm text-gray-600">{t('status')}: {order.status} | {t('amount')}: ₹{order.totalAmount}</p>
                </div>
                <select
                  className="border rounded px-2 py-1"
                  value={order.status}
                  onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                >
                  <option value="pending">{t('adminPending')}</option>
                  <option value="preparing">{t('adminPreparing')}</option>
                  <option value="out_for_delivery">{t('adminOutForDelivery')}</option>
                  <option value="delivered">{t('adminDelivered')}</option>
                  <option value="cancelled">{t('adminCancelled')}</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mt-3">
                <input
                  className="border rounded px-2 py-1"
                  placeholder={t('adminDeliveryPartnerName')}
                  value={deliveryForm[order._id]?.partnerName || ''}
                  onChange={(e) => setDeliveryForm((prev) => ({ ...prev, [order._id]: { ...(prev[order._id] || {}), partnerName: e.target.value } }))}
                />
                <input
                  className="border rounded px-2 py-1"
                  placeholder={t('phone')}
                  value={deliveryForm[order._id]?.partnerPhone || ''}
                  onChange={(e) => setDeliveryForm((prev) => ({ ...prev, [order._id]: { ...(prev[order._id] || {}), partnerPhone: e.target.value } }))}
                />
                <input
                  className="border rounded px-2 py-1"
                  placeholder={t('adminVehicle')}
                  value={deliveryForm[order._id]?.vehicle || ''}
                  onChange={(e) => setDeliveryForm((prev) => ({ ...prev, [order._id]: { ...(prev[order._id] || {}), vehicle: e.target.value } }))}
                />
                <button className="bg-indigo-600 text-white rounded px-3 py-1" onClick={() => assignDelivery(order._id)}>
                  {t('adminAssignDelivery')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg shadow p-4">
        <h2 className="text-xl font-semibold mb-3">{t('adminManageCustomers')} ({customers.length})</h2>
        <div className="space-y-2">
          {customers.length === 0 ? <EmptyRow /> : customers.map((customer) => (
            <div key={customer._id} className="flex items-center justify-between border rounded p-3">
              <div>
                <p className="font-semibold">{customer.name} ({customer.email})</p>
                <p className="text-sm text-gray-600">{t('adminActive')}: {customer.isActive ? t('adminYes') : t('adminNo')}</p>
              </div>
              <button
                className={`${customer.isActive ? 'bg-red-600' : 'bg-green-600'} text-white px-3 py-1 rounded`}
                onClick={() => toggleCustomerBlock(customer)}
              >
                {customer.isActive ? t('adminBlock') : t('adminUnblock')}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg shadow p-4 mt-6">
        <h2 className="text-xl font-semibold mb-3">{t('adminPaymentMonitoring')} ({payments.length})</h2>
        <div className="space-y-2">
          {payments.length === 0 ? <EmptyRow /> : payments.map((payment) => (
            <div key={payment._id} className="flex items-center justify-between border rounded p-3">
              <div>
                <p className="font-semibold">{t('orders')}: {payment.order?.orderNumber || t('adminNA')} | {t('customer')}: {payment.customer?.name || t('adminNA')}</p>
                <p className="text-sm text-gray-600">{t('adminMethod')}: {payment.method} | {t('amount')}: ₹{payment.amount} | {t('status')}: {payment.status}</p>
                <p className="text-sm text-gray-600">
                  {t('adminPlatformFee')}: ₹{payment.platformFee || 0} | {t('adminFarmerPayout')}: ₹{payment.farmerPayout || payment.amount || 0} | {t('adminPayoutStatus')}: {payment.payoutStatus || t('adminPending')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="border rounded px-2 py-1"
                  value={payment.status}
                  onChange={(e) => updatePaymentStatus(payment._id, e.target.value)}
                >
                  <option value="initiated">{t('adminInitiated')}</option>
                  <option value="processing">{t('adminProcessing')}</option>
                  <option value="completed">{t('adminCompleted')}</option>
                  <option value="failed">{t('adminFailed')}</option>
                  <option value="refunded">{t('adminRefunded')}</option>
                </select>
                {payment.status === 'completed' && payment.payoutStatus !== 'processed' && (
                  <button
                    className="bg-indigo-600 text-white px-3 py-1 rounded"
                    onClick={() => processFarmerPayout(payment._id)}
                  >
                    {t('adminProcessPayout')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg shadow p-4 mt-6">
        <h2 className="text-xl font-semibold mb-3">{t('adminManageComplaints')} ({complaints.length})</h2>
        <div className="space-y-2">
          {complaints.length === 0 ? <EmptyRow /> : complaints.map((ticket) => (
            <div key={ticket._id} className="border rounded p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{ticket.subject} - {ticket.name} ({ticket.email})</p>
                  <p className="text-sm text-gray-600">{ticket.message}</p>
                </div>
                <select
                  className="border rounded px-2 py-1"
                  value={ticket.status}
                  onChange={(e) => updateComplaintStatus(ticket._id, e.target.value)}
                >
                  <option value="open">{t('adminOpen')}</option>
                  <option value="closed">{t('adminClosed')}</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminManagement;
