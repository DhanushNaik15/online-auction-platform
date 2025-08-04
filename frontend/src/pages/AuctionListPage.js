// frontend/src/pages/AuctionListPage.js
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import "./AuctionListPage.css";

const AuctionListPage = () => {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const fetchAuctions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams();
      if (searchTerm) {
        query.append("search", searchTerm);
      }
      if (selectedCategory) {
        query.append("category", selectedCategory);
      }

      const queryString = query.toString();
      const url = `http://localhost:5000/api/auctions${
        queryString ? `?${queryString}` : ""
      }`;

      const { data } = await axios.get(url);
      setAuctions(data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching auctions:", err);
      setError("Failed to load auctions. Please try again later.");
      setLoading(false);
    }
  }, [searchTerm, selectedCategory]);

  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  if (loading) {
    return <div className="loading-message">Loading auctions...</div>;
  }

  if (error) {
    return <div className="error-container">Error: {error}</div>;
  }

  return (
    <div className="auction-list-container">
      <h1 className="auction-list-heading">Active Auctions</h1>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search items..."
          value={searchTerm}
          onChange={handleSearchChange}
          className="search-input"
        />
        <select
          value={selectedCategory}
          onChange={handleCategoryChange}
          className="category-select"
        >
          <option value="">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Fashion">Fashion</option>
          <option value="Home">Home & Garden</option>
          <option value="Collectibles">Collectibles</option>
          <option value="Vehicles">Vehicles</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {auctions.length === 0 && !loading && !error ? (
        <div className="no-auctions-message">
          <h2>No Active Auctions Found</h2>
          <p>
            It looks like there are no items currently up for auction matching
            your criteria. Be the first to list one!
          </p>
          <Link to="/create-auction" className="create-auction-button">
            Create an Auction Now
          </Link>
        </div>
      ) : (
        <div className="auction-grid">
          {auctions.map((auction) => (
            <div key={auction._id} className="auction-card">
              <Link to={`/auction/${auction._id}`} className="card-link">
                <>
                  {auction.images && auction.images.length > 0 ? (
                    <img
                      src={`http://localhost:5000${auction.images[0]}`} // <--- CRITICAL FIX APPLIED HERE
                      alt={auction.title}
                      className="card-image"
                    />
                  ) : (
                    <div className="card-image-placeholder">No Image</div>
                  )}
                  <div className="card-content">
                    <h3 className="card-title">{auction.title}</h3>
                    <p className="card-description">
                      {auction.description.substring(0, 100)}...
                    </p>
                    <div className="details-row">
                      <p>
                        Starting Bid:{" "}
                        <span className="bold-text">
                          ${auction.startingBid.toFixed(2)}
                        </span>
                      </p>
                      <p>
                        Current Bid:{" "}
                        <span className="bold-text">
                          ${auction.currentBid.toFixed(2)}
                        </span>
                      </p>
                    </div>
                    <div className="details-row">
                      <p>
                        Category:{" "}
                        <span className="bold-text">{auction.category}</span>
                      </p>
                      <p>
                        Ends:{" "}
                        <span className="bold-text">
                          {formatDateTime(auction.auctionEnds)}
                        </span>
                      </p>
                    </div>
                    <p className="seller-info">
                      Seller: {auction.seller ? auction.seller.username : "N/A"}
                    </p>
                  </div>
                </>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuctionListPage;
