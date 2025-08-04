// frontend/src/pages/AboutPage.js
import React from "react";
import "./AboutPage.css"; // <--- NEW: Import CSS for this page

const AboutPage = () => {
  return (
    <div className="about-container">
      <h1 className="about-heading">About Our Auction Platform</h1>
      <div className="about-content">
        <p>
          Welcome to the premier destination for discerning collectors and
          passionate sellers. Our platform is meticulously crafted to bring the
          thrill of live auctions directly to your fingertips, anywhere in the
          world.
        </p>
        <p>
          Founded on principles of transparency, security, and unparalleled user
          experience, we strive to create a seamless environment where exquisite
          items find new homes. From rare collectibles to unique fashion pieces,
          every item tells a story, and we are here to facilitate its next
          chapter.
        </p>
        <p>
          Our real-time bidding system ensures that every bid placed is
          instantly reflected, offering an authentic and dynamic auction
          atmosphere. With secure user authentication, personalized profiles,
          and comprehensive item tracking, we empower both buyers and sellers
          with the tools they need to succeed.
        </p>
        <p>
          Join our community of enthusiasts today and experience the art of the
          auction, reimagined for the digital age.
        </p>
        <div className="about-contact-info">
          <h3>Contact Us</h3>
          <p>
            Email:{" "}
            <a href="mailto:support@auctionplatform.com">
              support@auctionplatform.com
            </a>
          </p>
          <p>Phone: +1 (555) 123-4567</p>
          <p>Address: 123 Auction Lane, Collection City, LV 90210</p>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
