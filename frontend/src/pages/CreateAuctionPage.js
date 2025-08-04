// frontend/src/pages/CreateAuctionPage.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { useNotification } from "../context/NotificationContext"; // For notifications
import "./CreateAuctionPage.css";

const CreateAuctionPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { setNotification } = useNotification(); // Get setNotification

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startingBid, setStartingBid] = useState("");
  const [auctionEnds, setAuctionEnds] = useState("");
  const [category, setCategory] = useState("Other");
  // const [images, setImages] = useState(''); // REMOVE THIS (for URL input)
  const [selectedFiles, setSelectedFiles] = useState([]); // <--- NEW STATE FOR FILES
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = (e) => {
    // <--- NEW: Handle file input change
    setSelectedFiles(Array.from(e.target.files)); // Convert FileList to Array
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!user || !user.token) {
      const msg = "You must be logged in to create an auction.";
      setError(msg);
      setNotification({ message: msg, type: "error" });
      return;
    }

    const formData = new FormData(); // <--- NEW: Use FormData for file uploads
    formData.append("title", title);
    formData.append("description", description);
    formData.append("startingBid", parseFloat(startingBid)); // Ensure number format
    formData.append("auctionEnds", auctionEnds); // Send as string, backend parses
    formData.append("category", category);

    // Append each selected file to FormData
    selectedFiles.forEach((file) => {
      formData.append("images", file); // 'images' must match the Multer field name in backend
    });

    try {
      const config = {
        headers: {
          "Content-Type": "multipart/form-data", // <--- CRITICAL: Set content type for files
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        "http://localhost:5000/api/auctions", // Backend API endpoint
        formData, // <--- Send FormData
        config
      );

      setSuccess("Auction created successfully!");
      setNotification({
        message: "Auction created successfully!",
        type: "success",
      }); // <--- Success Notification
      setTitle("");
      setDescription("");
      setStartingBid("");
      setAuctionEnds("");
      setCategory("Other");
      // setImages(''); // REMOVE THIS
      setSelectedFiles([]); // <--- Clear selected files

      // Redirect to the newly created auction's detail page or auction list
      navigate(`/auction/${data._id}`);
    } catch (err) {
      console.error("Error creating auction:", err);
      const msg =
        err.response?.data?.message ||
        "Failed to create auction. Please try again.";
      setError(msg);
      setNotification({ message: msg, type: "error" });
    }
  };

  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    return now.toISOString().slice(0, 16);
  };

  return (
    <div className="create-auction-container">
      <h2>Create New Auction Listing</h2>
      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}
      <form onSubmit={handleSubmit} className="auction-form">
        {" "}
        {/* Form starts here */}
        <div className="form-group">
          <label htmlFor="title">Title:</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label htmlFor="description">Description:</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows="4"
            className="form-input form-textarea"
          ></textarea>
        </div>
        <div className="form-group">
          <label htmlFor="startingBid">Starting Bid (USD):</label>
          <input
            type="number"
            id="startingBid"
            value={startingBid}
            onChange={(e) => setStartingBid(e.target.value)}
            required
            min="0.01"
            step="0.01"
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label htmlFor="auctionEnds">Auction Ends (Date & Time):</label>
          <input
            type="datetime-local"
            id="auctionEnds"
            value={auctionEnds}
            onChange={(e) => setAuctionEnds(e.target.value)}
            required
            min={getMinDateTime()}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label htmlFor="category">Category:</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="form-input form-select"
          >
            <option value="">Select Category</option>{" "}
            {/* Added a default empty option */}
            <option value="Electronics">Electronics</option>
            <option value="Fashion">Fashion</option>
            <option value="Home">Home & Garden</option>
            <option value="Collectibles">Collectibles</option>
            <option value="Vehicles">Vehicles</option>
            <option value="Other">Other</option>
          </select>
        </div>
        {/* --- NEW: File input for images --- */}
        <div className="form-group">
          <label htmlFor="images">Upload Images (Max 5, up to 5MB each):</label>
          <input
            type="file"
            id="images"
            multiple // Allow multiple file selection
            onChange={handleFileChange}
            accept="image/*" // Restrict to image files
            className="form-input file-input"
          />
          {selectedFiles.length > 0 && (
            <p className="selected-files-info">
              Selected: {selectedFiles.map((file) => file.name).join(", ")}
            </p>
          )}
        </div>
        {/* --- END NEW --- */}
        <button type="submit" className="form-button">
          Create Auction
        </button>
      </form>
    </div>
  );
};

export default CreateAuctionPage;
