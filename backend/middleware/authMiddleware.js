// backend/middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach user to the request (without password)
      req.user = await User.findById(decoded.id).select("-password");

      // --- ADD THIS LOG ---
      console.log("Auth Middleware: Decoded User ID:", decoded.id);
      console.log(
        "Auth Middleware: req.user after findById:",
        req.user ? req.user.username : "User not found in DB"
      );
      // --- END ADDITION ---

      next(); // Proceed to the next middleware or route handler
    } catch (error) {
      console.error("Auth Middleware Error:", error.message); // Log the specific error
      res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    console.error("Auth Middleware Error: No token provided"); // Log this case too
    res.status(401).json({ message: "Not authorized, no token" });
  }
};

module.exports = protect;
