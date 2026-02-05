import React from 'react';
import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

// Props: roles (array of allowed roles), children
const ProtectedRoute = ({ roles = [], children }) => {
  const { user } = useAuthStore();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
