// frontend/src/pages/LandingPage.js
import React from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css"; // <--- NEW: Import CSS for this page

// You'll need a suitable video file for this.
// For demonstration, I'll use a placeholder.
// Replace 'your_cyberpunk_video_loop.mp4' with your actual video path.
// You can find free video loops on sites like Pexels, Pixabay, etc.
// Save your video in the `frontend/public` folder and reference it directly,
// e.g., if you put it in `frontend/public/videos/cyberpunk_loop.mp4`,
// the src would be `/videos/cyberpunk_loop.mp4`
const VIDEO_SRC = "/videos/cyberpunk_loop.mp4"; // Placeholder - CHANGE THIS TO YOUR VIDEO PATH

const LandingPage = () => {
  return (
    <div className="landing-page-container">
      <video autoPlay loop muted className="video-background">
        <source src={VIDEO_SRC} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div className="overlay-content">
        <h1 className="landing-title">
          <span className="glow-text-primary">DIGITAL</span>
          <span className="glow-text-secondary">EXCHANGE</span>
        </h1>
        <p className="landing-subtitle">
          Auction Platform: Where the Future of Bidding Unfolds.
        </p>
        <div className="landing-buttons">
          <Link to="/auctions" className="landing-button explore-button">
            Explore Auctions
          </Link>
          <Link to="/register" className="landing-button register-button">
            Join the Network
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
