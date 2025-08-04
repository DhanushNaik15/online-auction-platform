// frontend/src/components/PrivateRoute.js
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PrivateRoute = ({ component: Component, ...rest }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>; // Or a spinner/loader component
  }

  // If user is logged in, render the component, otherwise redirect to login
  return user ? <Component {...rest} /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;
