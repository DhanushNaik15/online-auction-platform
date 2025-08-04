// backend/routes/authRoutes.js
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User"); // User model
const protect = require("../middleware/authMiddleware"); // Middleware
const sendEmail = require("../utils/sendEmail"); // <--- NEW: Import sendEmail utility

// Function to generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "1h", // Token expires in 1 hour
  });
};

// @desc    Register a new user (MODIFIED FOR EMAIL NOTIFICATION)
// @route   POST /api/auth/register
// @access  Public
router.post("/register", async (req, res) => {
  const { username, email, password } = req.body;

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      username,
      email,
      password,
    });

    if (user) {
      // --- NEW: Send Welcome Email ---
      const emailSubject = `Welcome to DigitalExchange, ${user.username}!`;
      const emailMessage = `
        <p>Dear ${user.username},</p>
        <p>Welcome to <strong>DigitalExchange Auction Platform</strong>!</p>
        <p>We're thrilled to have you join our community. You can now explore a wide range of auctions and start placing your bids.</p>
        <p>Get started by Browse our active auctions: <a href="http://localhost:3002/auctions">Explore Auctions</a></p>
        <p>If you have any questions, feel free to contact our support team.</p>
        <p>Happy bidding!</p>
        <p>The DigitalExchange Team</p>
      `;
      await sendEmail({
        email: user.email,
        subject: emailSubject,
        message: emailMessage,
      });
      // --- END NEW ---

      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.error("Error during user registration or welcome email:", error); // Updated log
    res.status(500).json({ message: "Server error during registration." }); // More specific error message
  }
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// @desc    Get user profile (protected route example)
// @route   GET /api/auth/profile
// @access  Private
router.get("/profile", protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
