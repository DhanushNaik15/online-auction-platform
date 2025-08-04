// frontend/src/components/Navbar.js
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        Auction Platform
      </Link>
      <div className="navbar-links">
        <Link to="/auctions" className="navbar-link">
          Auctions
        </Link>
        <Link to="/about" className="navbar-link">
          {" "}
          {/* <--- NEW LINK */}
          About
        </Link>
        {user ? (
          <>
            <Link to="/create-auction" className="navbar-link">
              Create Auction
            </Link>
            <Link to="/profile" className="navbar-link">
              Profile ({user.username})
            </Link>
            <button onClick={handleLogout} className="navbar-button">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="navbar-link">
              Login
            </Link>
            <Link to="/register" className="navbar-link">
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
