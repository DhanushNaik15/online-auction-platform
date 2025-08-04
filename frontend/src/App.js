// frontend/src/App.js
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar"; // We might modify Navbar for this page
import PrivateRoute from "./components/PrivateRoute";

// Pages
import LandingPage from "./pages/LandingPage"; // <--- NEW IMPORT
import HomePage from "./pages/HomePage"; // This will become a sub-route or be removed
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AuctionListPage from "./pages/AuctionListPage";
import AuctionDetailPage from "./pages/AuctionDetailPage";
import ProfilePage from "./pages/ProfilePage";
import CreateAuctionPage from "./pages/CreateAuctionPage";
import AboutPage from "./pages/AboutPage";

function App() {
  return (
    <Router>
      {/* Navbar might be conditionally rendered or styled differently on landing page */}
      {/* For now, we'll keep it, but it might overlap the landing page content */}
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<LandingPage />} />{" "}
          {/* <--- NEW: LandingPage as root */}
          <Route path="/home" element={<HomePage />} />{" "}
          {/* <--- Optional: Move original HomePage */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/about" element={<AboutPage />} />
          {/* Protected Routes */}
          <Route path="/auctions" element={<AuctionListPage />} />
          <Route path="/auction/:id" element={<AuctionDetailPage />} />
          <Route
            path="/profile"
            element={<PrivateRoute component={ProfilePage} />}
          />
          <Route
            path="/create-auction"
            element={<PrivateRoute component={CreateAuctionPage} />}
          />
        </Routes>
      </main>
    </Router>
  );
}

export default App;
