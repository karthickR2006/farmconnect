import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import Header from './components/Header';
import ErrorBoundary, { ErrorBoundaryWithToast } from './components/ErrorBoundary';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import FarmerDashboard from './pages/farmer/Dashboard';
import CustomerMarketplace from './pages/customer/Marketplace';
import CustomerOrders from './pages/customer/Orders';
import Checkout from './pages/customer/Checkout';
import ContactSupport from './pages/ContactSupport';
import ProtectedRoute from './components/ProtectedRoute';
import AdminDashboard from './pages/admin/Dashboard';
import AdminManagement from './pages/admin/Management';

function App() {

  return (
    <LanguageProvider>
      <Router>
        {/* global boundary will catch unexpected component errors */}
        <ErrorBoundaryWithToast>
          <Header />
          <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/support" element={<ContactSupport />} />

        {/* Farmer Routes */}
        <Route
          path="/farmer/dashboard"
          element={
            <ProtectedRoute roles={["farmer"]}>
              <FarmerDashboard />
            </ProtectedRoute>
          }
        />

        {/* Customer / Admin Routes */}
        <Route
          path="/marketplace"
          element={
            <ProtectedRoute roles={["customer","admin"]}>
              <CustomerMarketplace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute roles={["customer","admin"]}>
              <CustomerOrders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute roles={["customer","admin"]}>
              <Checkout />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/manage"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminManagement />
            </ProtectedRoute>
          }
        />

        {/* 404 Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
        </ErrorBoundaryWithToast>
    </Router>
    </LanguageProvider>
  );
}

export default App;
