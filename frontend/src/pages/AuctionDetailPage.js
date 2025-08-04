// frontend/src/pages/AuctionDetailPage.js
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { io } from "socket.io-client";
import { useNotification } from "../context/NotificationContext"; // <--- NEW IMPORT for notifications
import "./AuctionDetailPage.css";

const socket = io("http://localhost:5000");

const AuctionDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { setNotification } = useNotification(); // <--- Get setNotification function

  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [bidError, setBidError] = useState(""); // Keeping local bidError for form validation
  const [countdown, setCountdown] = useState("");
  const [isHighestBidder, setIsHighestBidder] = useState(false); // <--- NEW STATE for highest bidder check

  // --- useEffect for fetching initial auction data ---
  useEffect(() => {
    const fetchAuction = async () => {
      try {
        const { data } = await axios.get(
          `http://localhost:5000/api/auctions/${id}`
        );
        setAuction(data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching auction details:", err);
        setError(
          "Failed to load auction details. It might not exist or an error occurred."
        );
        setLoading(false);
        setNotification({
          message: "Failed to load auction details.",
          type: "error",
        }); // Notification
      }
    };

    fetchAuction();
  }, [id, setNotification]); // Added setNotification to dependencies

  // --- useEffect for Socket.io integration and real-time updates ---
  useEffect(() => {
    if (!id) return; // Ensure auction ID is available

    // 1. Join the specific auction room
    socket.emit("joinAuctionRoom", id);
    console.log(`Joined Socket.io room: ${id}`);

    // 2. Listen for new bids
    socket.on("newBid", (updatedAuction) => {
      console.log("New bid received via Socket.io:", updatedAuction);
      setAuction(updatedAuction); // Update state with the real-time bid

      // Update isHighestBidder state on new bid
      if (
        user &&
        updatedAuction.bidHistory &&
        updatedAuction.bidHistory.length > 0
      ) {
        const lastBid =
          updatedAuction.bidHistory[updatedAuction.bidHistory.length - 1];
        setIsHighestBidder(lastBid.bidder && lastBid.bidder._id === user._id); // Check if user is the last bidder
        if (lastBid.bidder._id !== user._id) {
          // If someone else bid, show info notification
          setNotification({
            message: `New bid placed on "${
              updatedAuction.title
            }" for $${lastBid.amount.toFixed(2)}`,
            type: "info",
          });
        }
      } else {
        setIsHighestBidder(false); // No bids or no user logged in
      }
    });

    // 3. Listen for auction ending
    socket.on("auctionEnded", (updatedAuction) => {
      if (updatedAuction._id === id) {
        // Only update if it's the current auction
        console.log("Auction ended via Socket.io:", updatedAuction);
        setAuction(updatedAuction);
        setNotification({
          message: `${updatedAuction.title} has ended! ${
            updatedAuction.winner
              ? "Winner: " + updatedAuction.winner.username
              : "No winner."
          }`,
          type: "info",
        });
      }
    });

    // 4. Listen for general auction updates (e.g., used for auction list page but good to have here)
    socket.on("auctionUpdated", (updatedAuction) => {
      if (updatedAuction._id === id) {
        // Only update if it's the current auction
        console.log("Auction updated via Socket.io:", updatedAuction);
        setAuction(updatedAuction);
      }
    });

    // 5. Cleanup on component unmount
    return () => {
      socket.emit("leaveAuctionRoom", id);
      socket.off("newBid"); // Remove listener
      socket.off("auctionUpdated"); // Remove listener
      socket.off("auctionEnded"); // Remove listener
      console.log(`Left Socket.io room: ${id}`);
    };
  }, [id, user, setNotification]); // Added setNotification to dependencies

  // --- useEffect to determine initial isHighestBidder status ---
  useEffect(() => {
    if (
      user &&
      auction &&
      auction.bidHistory &&
      auction.bidHistory.length > 0
    ) {
      const lastBid = auction.bidHistory[auction.bidHistory.length - 1];
      setIsHighestBidder(lastBid.bidder && lastBid.bidder._id === user._id);
    } else {
      setIsHighestBidder(false);
    }
  }, [user, auction]); // Recalculate if user or auction data changes

  // --- useEffect for countdown timer ---
  useEffect(() => {
    if (auction && auction.auctionEnds) {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const endTime = new Date(auction.auctionEnds).getTime();
        const distance = endTime - now;

        if (distance < 0) {
          clearInterval(interval);
          setCountdown("Auction Ended");
          if (auction.isActive) {
            axios
              .get(`http://localhost:5000/api/auctions/${id}`)
              .then(({ data }) => setAuction(data))
              .catch((err) =>
                console.error("Error refetching ended auction:", err)
              );
          }
        } else {
          const days = Math.floor(distance / (1000 * 60 * 60 * 24));
          const hours = Math.floor(
            (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
          );
          const minutes = Math.floor(
            (distance % (1000 * 60 * 60)) / (1000 * 60)
          );
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          setCountdown(`${days}d ${hours}h ${minutes}m ${seconds}s`);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [auction, id]);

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

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    setBidError(""); // Clear local form error

    if (!user || !user.token) {
      const msg = "You must be logged in to place a bid.";
      setBidError(msg);
      setNotification({ message: msg, type: "error" });
      return;
    }

    const bid = parseFloat(bidAmount);

    if (isNaN(bid) || bid <= auction.currentBid) {
      const msg = `Bid must be a number greater than the current bid ($${auction.currentBid.toFixed(
        2
      )})`;
      setBidError(msg);
      setNotification({ message: msg, type: "error" });
      return;
    }

    if (user._id === auction.seller._id) {
      const msg = "You cannot bid on your own auction.";
      setBidError(msg);
      setNotification({ message: msg, type: "error" });
      return;
    }
    if (!auction.isActive || new Date(auction.auctionEnds) <= new Date()) {
      const msg = "This auction is no longer active.";
      setBidError(msg);
      setNotification({ message: msg, type: "error" });
      return;
    }

    // Frontend Check: Prevent bidding if current user is already the highest bidder
    if (isHighestBidder) {
      const msg = "You are already the highest bidder!";
      setBidError(msg);
      setNotification({ message: msg, type: "info" });
      return;
    }

    try {
      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `http://localhost:5000/api/auctions/${auction._id}/bid`,
        { amount: bid },
        config
      );

      setAuction(data.auction); // Update state with the auction object received from backend (for immediate visual update)
      setBidAmount(""); // Clear bid input
      setBidError(""); // Clear any previous local form error
      setNotification({ message: "Bid placed successfully!", type: "success" }); // Notification
    } catch (err) {
      console.error("Error placing bid:", err);
      const msg =
        err.response?.data?.message || "Failed to place bid. Please try again.";
      setBidError(msg);
      setNotification({ message: msg, type: "error" });
    }
  };

  if (loading) {
    return <div className="loading-message">Loading auction details...</div>;
  }

  if (error || !auction) {
    return <div className="error-container">{error}</div>;
  }

  return (
    <div className="auction-detail-container">
      <div className="detail-header">
        <h1 className="detail-title">{auction.title}</h1>
        <p className="detail-category">
          Category: <span>{auction.category}</span>
        </p>
      </div>

      <div className="detail-content">
        <div className="detail-image-gallery">
          {auction.images && auction.images.length > 0 ? (
            auction.images.map((imgSrc, index) => (
              <img
                key={index}
                src={`http://localhost:5000${imgSrc}`} // <--- Fixed image source
                alt={`${auction.title} ${index + 1}`}
                className="detail-image"
              />
            ))
          ) : (
            <div className="detail-image-placeholder">No Image Available</div>
          )}
        </div>

        <div className="detail-info">
          <p className="detail-description">{auction.description}</p>
          <p className="detail-seller">
            Listed by:{" "}
            <span>{auction.seller ? auction.seller.username : "N/A"}</span>
          </p>

          <div className="detail-bidding-info">
            <p>
              Starting Bid:{" "}
              <span className="bold-value">
                ${auction.startingBid.toFixed(2)}
              </span>
            </p>
            <p>
              Current Bid:{" "}
              <span className="bold-value">
                ${auction.currentBid.toFixed(2)}
              </span>
            </p>
            <p
              className={`detail-countdown ${
                countdown === "Auction Ended" ? "ended" : ""
              }`}
            >
              Auction Ends: <span>{countdown}</span> (
              {formatDateTime(auction.auctionEnds)})
            </p>
            {auction.winner && (
              <p className="detail-winner">
                Winner: <span>{auction.winner.username}</span>
              </p>
            )}
          </div>

          {!auction.isActive && (
            <div className="auction-status-ended">
              <h2>This Auction Has Ended!</h2>
            </div>
          )}

          {user &&
          auction.isActive &&
          !auction.winner &&
          user._id !== auction.seller._id ? (
            isHighestBidder ? (
              <p className="highest-bidder-message">
                You are currently the highest bidder!
              </p>
            ) : (
              <form onSubmit={handlePlaceBid} className="bid-form">
                <input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder={`Enter bid (min $${(
                    auction.currentBid + 0.01
                  ).toFixed(2)})`}
                  required
                  min={(auction.currentBid + 0.01).toFixed(2)}
                  step="0.01"
                  className="form-input bid-input"
                />
                <button type="submit" className="form-button bid-button">
                  Place Bid
                </button>
                {bidError && <p className="bid-error-message">{bidError}</p>}
              </form>
            )
          ) : !user ? (
            <p className="bid-login-message">
              Please <Link to="/login">log in</Link> to place a bid.
            </p>
          ) : auction.seller && user._id === auction.seller._id ? (
            <p className="bid-seller-message">
              You are the seller of this item.
            </p>
          ) : null}

          <div className="bid-history">
            <h3>Bid History ({auction.bidHistory.length})</h3>
            {auction.bidHistory.length === 0 ? (
              <p>No bids yet.</p>
            ) : (
              <ul className="bid-list">
                {auction.bidHistory
                  .slice()
                  .reverse()
                  .map(
                    (
                      bid,
                      index // Show most recent first
                    ) => (
                      <li key={index} className="bid-item">
                        <span className="bid-amount">
                          ${bid.amount.toFixed(2)}
                        </span>{" "}
                        by{" "}
                        <span className="bidder-name">
                          {bid.bidder.username}
                        </span>{" "}
                        at{" "}
                        <span className="bid-timestamp">
                          {formatDateTime(bid.timestamp)}
                        </span>
                      </li>
                    )
                  )}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuctionDetailPage;
