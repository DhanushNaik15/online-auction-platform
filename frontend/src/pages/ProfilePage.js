// frontend/src/pages/ProfilePage.js
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import { useNotification } from "../context/NotificationContext"; // NEW: for notifications
import "./ProfilePage.css";

const ProfilePage = () => {
  const { user } = useAuth();
  const { setNotification } = useNotification(); // NEW: Get setNotification
  const [activeTab, setActiveTab] = useState("listings");
  const [userListings, setUserListings] = useState([]);
  const [userBids, setUserBids] = useState([]);
  const [userWonItems, setUserWonItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || !user.token) {
      setError("You must be logged in to view your profile.");
      setLoading(false);
      return;
    }

    const config = {
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    };

    const fetchProfileData = async () => {
      setLoading(true);
      setError("");
      try {
        const [listingsRes, bidsRes, wonItemsRes] = await Promise.all([
          axios.get("http://localhost:5000/api/auctions/my-listings", config),
          axios.get("http://localhost:5000/api/auctions/my-bids", config),
          axios.get("http://localhost:5000/api/auctions/my-won-items", config),
        ]);

        setUserListings(listingsRes.data);
        setUserBids(bidsRes.data);
        setUserWonItems(wonItemsRes.data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching profile data:", err);
        setError("Failed to load profile data. Please try again.");
        setLoading(false);
        setNotification({
          message: "Failed to load profile data.",
          type: "error",
        }); // NEW: Notification
      }
    };

    fetchProfileData();
  }, [user, setNotification]); // Added setNotification to dependencies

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

  const getUserHighestBid = (item) => {
    if (!user || !item.bidHistory || item.bidHistory.length === 0) return null;
    const userBidsOnItem = item.bidHistory.filter(
      (bid) => bid.bidder && bid.bidder._id === user._id
    );
    if (userBidsOnItem.length === 0) return null;
    return Math.max(...userBidsOnItem.map((bid) => bid.amount));
  };

  const handleProceedToPayment = (item) => {
    setNotification({
      message: `Simulating payment for "${item.title}". In a real app, this would redirect to a payment gateway.`,
      type: "info",
    });
    console.log(
      `Proceeding to payment for item ID: ${item._id}, Winning Bid: $${item.currentBid}`
    );
  };

  // NEW: Handle marking item as paid
  const handleMarkAsPaid = async (itemId) => {
    if (!user || !user.token) {
      setNotification({
        message: "You must be logged in to mark an item as paid.",
        type: "error",
      });
      return;
    }
    const confirm = window.confirm(
      "Are you sure you want to mark this item as paid?"
    );
    if (!confirm) return;

    try {
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };
      const { data } = await axios.put(
        `http://localhost:5000/api/auctions/${itemId}/mark-paid`,
        {},
        config
      );
      setNotification({ message: data.message, type: "success" });
      // Refresh data after successful update
      // Re-fetch all profile data to ensure all tabs are updated
      const [listingsRes, bidsRes, wonItemsRes] = await Promise.all([
        axios.get("http://localhost:5000/api/auctions/my-listings", config),
        axios.get("http://localhost:5000/api/auctions/my-bids", config),
        axios.get("http://localhost:5000/api/auctions/my-won-items", config),
      ]);
      setUserListings(listingsRes.data);
      setUserBids(bidsRes.data);
      setUserWonItems(wonItemsRes.data);
    } catch (err) {
      console.error("Error marking as paid:", err);
      setNotification({
        message: err.response?.data?.message || "Failed to mark item as paid.",
        type: "error",
      });
    }
  };

  if (loading) {
    return <div className="loading-message">Loading profile...</div>;
  }

  if (error) {
    return <div className="error-container">Error: {error}</div>;
  }

  if (!user) {
    return (
      <div className="error-container">Please log in to view your profile.</div>
    );
  }

  return (
    <div className="profile-container">
      <h1 className="profile-heading">Welcome, {user.username}!</h1>

      <div className="profile-tabs">
        <button
          className={`tab-button ${activeTab === "listings" ? "active" : ""}`}
          onClick={() => setActiveTab("listings")}
        >
          My Listings
        </button>
        <button
          className={`tab-button ${activeTab === "bids" ? "active" : ""}`}
          onClick={() => setActiveTab("bids")}
        >
          My Bids
        </button>
        <button
          className={`tab-button ${activeTab === "won" ? "active" : ""}`}
          onClick={() => setActiveTab("won")}
        >
          Items Won
        </button>
      </div>

      <div className="tab-content">
        {activeTab === "listings" && (
          <div className="profile-section">
            <h3 className="section-title">
              My Auction Listings ({userListings.length})
            </h3>
            {userListings.length === 0 ? (
              <p className="no-items-message">
                You haven't listed any items yet.{" "}
                <Link to="/create-auction">Create one!</Link>
              </p>
            ) : (
              <div className="item-grid">
                {userListings.map((item) => (
                  <div key={item._id} className="profile-item-card">
                    <Link to={`/auction/${item._id}`} className="card-link">
                      <img
                        src={`http://localhost:5000${
                          item.images[0] || "/placeholder.jpg"
                        }`}
                        alt={item.title}
                        className="card-image"
                      />{" "}
                      {/* Ensure full image URL */}
                      <div className="card-info">
                        <h4 className="card-title">{item.title}</h4>
                        <p>
                          Current Bid:{" "}
                          <span>${item.currentBid.toFixed(2)}</span>
                        </p>
                        <p>
                          Status:{" "}
                          <span
                            className={
                              item.isActive ? "active-status" : "ended-status"
                            }
                          >
                            {item.isActive ? "Active" : "Ended"}
                          </span>
                        </p>
                        {!item.isActive && item.winner ? (
                          <>
                            <p>
                              Winner:{" "}
                              <span className="winner-name">
                                {item.winner.username}
                              </span>
                            </p>
                            <p>
                              Paid Status:{" "}
                              <span
                                className={
                                  item.isPaid ? "paid-status" : "unpaid-status"
                                }
                              >
                                {item.isPaid ? "Paid" : "Unpaid"}
                              </span>
                            </p>{" "}
                            {/* NEW */}
                          </>
                        ) : !item.isActive && !item.winner ? (
                          <p>
                            Status:{" "}
                            <span className="no-winner-status">
                              No Winner (No Bids)
                            </span>
                          </p>
                        ) : null}
                        <p>
                          Ends: <span>{formatDateTime(item.auctionEnds)}</span>
                        </p>
                      </div>
                    </Link>
                    <div className="card-actions">
                      {item.isActive ? (
                        <Link
                          to={`/auction/${item._id}`}
                          className="button-view-bids"
                        >
                          View Bids
                        </Link>
                      ) : item.winner ? (
                        item.isPaid ? (
                          // NEW: If paid, show green "Sold & Paid!"
                          <button className="button-action success-button">
                            Sold & Paid!
                          </button>
                        ) : (
                          // NEW: If not paid, show "Mark as Paid"
                          <button
                            onClick={() => handleMarkAsPaid(item._id)}
                            className="button-action primary-button"
                          >
                            Mark as Paid
                          </button>
                        )
                      ) : (
                        <button className="button-action default-button">
                          No Sale
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "bids" && (
          <div className="profile-section">
            <h3 className="section-title">My Bids ({userBids.length})</h3>
            {userBids.length === 0 ? (
              <p className="no-items-message">
                You haven't placed any bids yet.{" "}
                <Link to="/auctions">Browse auctions!</Link>
              </p>
            ) : (
              <div className="item-grid">
                {userBids.map((item) => {
                  const lastUserBid = getUserHighestBid(item);
                  const isOutbid =
                    item.isActive && lastUserBid < item.currentBid;
                  const isWinning =
                    item.isActive && lastUserBid === item.currentBid;
                  const hasWon =
                    !item.isActive &&
                    item.winner &&
                    item.winner._id === user._id;
                  const hasLost =
                    !item.isActive &&
                    item.winner &&
                    item.winner._id !== user._id;

                  return (
                    <div
                      key={item._id}
                      className={`profile-item-card ${
                        hasWon ? "won-card" : ""
                      } ${isOutbid ? "outbid-card" : ""}`}
                    >
                      <Link to={`/auction/${item._id}`} className="card-link">
                        <img
                          src={`http://localhost:5000${
                            item.images[0] || "/placeholder.jpg"
                          }`}
                          alt={item.title}
                          className="card-image"
                        />{" "}
                        {/* Ensure full image URL */}
                        <div className="card-info">
                          <h4 className="card-title">{item.title}</h4>
                          <p>
                            Your Highest Bid:{" "}
                            <span>
                              ${lastUserBid ? lastUserBid.toFixed(2) : "N/A"}
                            </span>
                          </p>
                          <p>
                            Current Bid:{" "}
                            <span>${item.currentBid.toFixed(2)}</span>
                          </p>
                          <p>
                            Status:
                            {item.isActive ? (
                              isWinning ? (
                                <span className="winning-status">Winning!</span>
                              ) : isOutbid ? (
                                <span className="outbid-status">Outbid!</span>
                              ) : (
                                <span className="active-status">Active</span>
                              )
                            ) : hasWon ? (
                              <span className="won-status">Won!</span>
                            ) : hasLost ? (
                              <span className="lost-status">Lost</span>
                            ) : (
                              <span className="ended-status">Ended</span>
                            )}
                          </p>
                          {!item.isActive && item.winner && (
                            <p>
                              Winner: <span>{item.winner.username}</span>
                            </p>
                          )}
                          <p>
                            Ends:{" "}
                            <span>{formatDateTime(item.auctionEnds)}</span>
                          </p>
                        </div>
                      </Link>
                      <div className="card-actions">
                        {hasWon && !item.isPaid && (
                          <button
                            onClick={() => handleProceedToPayment(item)}
                            className="button-action success-button"
                          >
                            Proceed to Payment
                          </button>
                        )}{" "}
                        {/* NEW: Only if not paid */}
                        {hasWon && item.isPaid && (
                          <button className="button-action default-button">
                            Payment Confirmed
                          </button>
                        )}{" "}
                        {/* NEW: Confirmation */}
                        {isOutbid && (
                          <Link
                            to={`/auction/${item._id}`}
                            className="button-action primary-button"
                          >
                            Bid Again!
                          </Link>
                        )}
                        {!item.isActive && !hasWon && !hasLost && (
                          <button className="button-action default-button">
                            Ended
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "won" && (
          <div className="profile-section">
            <h3 className="section-title">Items Won ({userWonItems.length})</h3>
            {userWonItems.length === 0 ? (
              <p className="no-items-message">
                You haven't won any auctions yet. Keep bidding!
              </p>
            ) : (
              <div className="item-grid">
                {userWonItems.map((item) => (
                  <div key={item._id} className="profile-item-card won-card">
                    <Link to={`/auction/${item._id}`} className="card-link">
                      <img
                        src={`http://localhost:5000${
                          item.images[0] || "/placeholder.jpg"
                        }`}
                        alt={item.title}
                        className="card-image"
                      />{" "}
                      {/* Ensure full image URL */}
                      <div className="card-info">
                        <h4 className="card-title">{item.title}</h4>
                        <p>
                          Your Winning Bid:{" "}
                          <span>${item.currentBid.toFixed(2)}</span>
                        </p>
                        <p>
                          Seller:{" "}
                          <span>
                            {item.seller ? item.seller.username : "N/A"}
                          </span>
                        </p>
                        <p>
                          Paid Status:{" "}
                          <span
                            className={
                              item.isPaid ? "paid-status" : "unpaid-status"
                            }
                          >
                            {item.isPaid ? "Paid" : "Unpaid"}
                          </span>
                        </p>{" "}
                        {/* NEW */}
                        <p>
                          Ends: <span>{formatDateTime(item.auctionEnds)}</span>
                        </p>
                      </div>
                    </Link>
                    <div className="card-actions">
                      {!item.isPaid && (
                        <button
                          onClick={() => handleProceedToPayment(item)}
                          className="button-action success-button"
                        >
                          Proceed to Payment
                        </button>
                      )}{" "}
                      {/* NEW: Only if not paid */}
                      {item.isPaid && (
                        <button className="button-action default-button">
                          Payment Confirmed
                        </button>
                      )}{" "}
                      {/* NEW: Confirmation */}
                      <button className="button-action primary-button">
                        Contact Seller
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
