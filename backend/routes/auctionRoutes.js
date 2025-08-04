// backend/routes/auctionRoutes.js
const express = require("express");
const router = express.Router();
const AuctionItem = require("../models/AuctionItem");
const protect = require("../middleware/authMiddleware");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// --- Multer Storage Configuration (remains the same) ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 1024 * 1024 * 5 }, // 5MB file size limit
});
// --- END Multer Configuration ---

module.exports = (io) => {
  // @desc    Create a new auction item (MODIFIED FOR IMAGE UPLOAD)
  // @route   POST /api/auctions
  // @access  Private
  router.post("/", protect, upload.array("images", 5), async (req, res) => {
    const { title, description, startingBid, auctionEnds, category } = req.body;
    const imagePaths = req.files
      ? req.files.map((file) => `/uploads/${file.filename}`)
      : [];

    const deleteUploadedFiles = (files) => {
      if (files) {
        files.forEach((file) => {
          const filePath = path.join(__dirname, "..", "uploads", file.filename);
          fs.unlink(filePath, (err) => {
            if (err) console.error("Error deleting uploaded file:", err);
          });
        });
      }
    };

    if (!title || !description || !startingBid || !auctionEnds) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({
        message:
          "Please enter all required fields: title, description, starting bid, and auction end time.",
      });
    }

    const auctionEndDate = new Date(auctionEnds);
    if (auctionEndDate <= new Date()) {
      deleteUploadedFiles(req.files);
      return res
        .status(400)
        .json({ message: "Auction end time must be in the future." });
    }

    try {
      const newItem = new AuctionItem({
        title,
        description,
        images: imagePaths,
        startingBid: parseFloat(startingBid),
        currentBid: parseFloat(startingBid),
        auctionEnds: auctionEndDate,
        seller: req.user._id,
        category: category || "Other",
      });

      const createdItem = await newItem.save();
      res.status(201).json(createdItem);
    } catch (error) {
      console.error("Error creating auction item:", error);
      deleteUploadedFiles(req.files);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // @desc    Place a bid on an auction item
  // @route   POST /api/auctions/:id/bid
  // @access  Private
  router.post("/:id/bid", protect, async (req, res) => {
    const { amount } = req.body;
    const itemId = req.params.id;
    const bidderId = req.user._id;

    try {
      const auction = await AuctionItem.findById(itemId).populate(
        "seller",
        "_id"
      );

      if (!auction) {
        return res.status(404).json({ message: "Auction item not found" });
      }

      if (!auction.isActive || new Date(auction.auctionEnds) <= new Date()) {
        return res
          .status(400)
          .json({ message: "This auction has ended or is no longer active." });
      }

      if (auction.seller._id.toString() === bidderId.toString()) {
        return res
          .status(400)
          .json({ message: "You cannot bid on your own auction." });
      }

      const newBidAmount = parseFloat(amount);

      if (isNaN(newBidAmount) || newBidAmount <= auction.currentBid) {
        return res.status(400).json({
          message: `Bid amount must be a number greater than the current bid ($${auction.currentBid.toFixed(
            2
          )}).`,
        });
      }

      if (auction.bidHistory.length > 0) {
        const lastBid = auction.bidHistory[auction.bidHistory.length - 1];
        const lastBidderId = lastBid.bidder._id;
        if (lastBidderId.toString() === bidderId.toString()) {
          return res
            .status(400)
            .json({ message: "You are already the highest bidder!" });
        }
      }

      auction.currentBid = newBidAmount;
      auction.bidHistory.push({
        bidder: bidderId,
        amount: newBidAmount,
        timestamp: new Date(),
      });

      await auction.save();

      const updatedAuction = await AuctionItem.findById(itemId)
        .populate("seller", "username email")
        .populate("bidHistory.bidder", "username email");

      io.to(itemId).emit("newBid", updatedAuction);
      io.emit("auctionUpdated", updatedAuction);

      res.json({
        message: "Bid placed successfully!",
        auction: updatedAuction,
      });
    } catch (error) {
      console.error("Error placing bid:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // @desc    Get all active auction items with optional search and filter
  // @route   GET /api/auctions?search=term&category=categoryName
  // @access  Public
  router.get("/", async (req, res) => {
    try {
      const { search, category } = req.query;
      let filter = {
        isActive: true,
        auctionEnds: { $gt: new Date() },
      };

      if (search) {
        filter.$or = [
          { title: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ];
      }

      if (category && category !== "All Categories") {
        filter.category = category;
      }

      const items = await AuctionItem.find(filter)
        .populate("seller", "username email")
        .sort({ auctionEnds: 1 });
      res.json(items);
    } catch (error) {
      console.error("Error fetching auction items with search/filter:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // --- CRITICAL: ALL SPECIFIC GET ROUTES MUST BE DEFINED BEFORE ANY GENERIC /:id ROUTES ---

  // @desc    Get auctions listed by the current user
  // @route   GET /api/auctions/my-listings
  // @access  Private
  router.get("/my-listings", protect, async (req, res) => {
    console.log(
      "Fetching my-listings for user ID:",
      req.user ? req.user._id : "N/A"
    );
    try {
      if (!req.user || !req.user._id) {
        return res
          .status(401)
          .json({ message: "User not authenticated or ID not found." });
      }
      const listings = await AuctionItem.find({ seller: req.user._id })
        .populate("seller", "username email")
        .populate("winner", "username email")
        .sort({ createdAt: -1 });
      res.json(listings);
    } catch (error) {
      console.error("Error fetching user listings:", error);
      if (error.kind === "ObjectId" && error.path === "_id") {
        console.error("Mongoose CastError on user ID:", error);
        return res
          .status(400)
          .json({ message: "Invalid user ID format in query." });
      }
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // @desc    Get auctions where the current user has placed a bid
  // @route   GET /api/auctions/my-bids
  // @access  Private
  router.get("/my-bids", protect, async (req, res) => {
    console.log(
      "Fetching my-bids for user ID:",
      req.user ? req.user._id : "N/A"
    );
    try {
      if (!req.user || !req.user._id) {
        return res
          .status(401)
          .json({ message: "User not authenticated or ID not found." });
      }
      const bidItems = await AuctionItem.find({
        "bidHistory.bidder": req.user._id,
      })
        .populate("seller", "username email")
        .populate("winner", "username email")
        .populate("bidHistory.bidder", "username email")
        .sort({ "bidHistory.timestamp": -1 });

      const uniqueBidItems = bidItems.filter(
        (item, index, self) =>
          index ===
          self.findIndex((t) => t._id.toString() === item._id.toString())
      );

      res.json(uniqueBidItems);
    } catch (error) {
      console.error("Error fetching user bids:", error);
      if (error.kind === "ObjectId" && error.path === "_id") {
        console.error("Mongoose CastError on user ID:", error);
        return res
          .status(400)
          .json({ message: "Invalid user ID format in query." });
      }
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // @desc    Get auctions won by the current user
  // @route   GET /api/auctions/my-won-items
  // @access  Private
  router.get("/my-won-items", protect, async (req, res) => {
    console.log(
      "Fetching my-won-items for user ID:",
      req.user ? req.user._id : "N/A"
    );
    try {
      if (!req.user || !req.user._id) {
        return res
          .status(401)
          .json({ message: "User not authenticated or ID not found." });
      }
      const wonItems = await AuctionItem.find({ winner: req.user._id })
        .populate("seller", "username email")
        .populate("winner", "username email")
        .sort({ auctionEnds: -1 });
      res.json(wonItems);
    } catch (error) {
      console.error("Error fetching user won items:", error);
      if (error.kind === "ObjectId") {
        console.error("Mongoose CastError on user ID:", error);
        return res
          .status(400)
          .json({ message: "Invalid user ID format in query." });
      }
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // --- NEW ENDPOINT: Mark Item as Paid ---
  // @desc    Mark a won auction item as paid
  // @route   PUT /api/auctions/:id/mark-paid
  // @access  Private (Seller of the item or Admin)
  router.put("/:id/mark-paid", protect, async (req, res) => {
    const itemId = req.params.id;
    const userId = req.user._id;

    try {
      const auction = await AuctionItem.findById(itemId);

      if (!auction) {
        return res.status(404).json({ message: "Auction item not found." });
      }

      if (auction.seller.toString() !== userId.toString()) {
        return res
          .status(403)
          .json({ message: "Not authorized to mark this item as paid." });
      }

      if (auction.isActive || !auction.winner) {
        return res
          .status(400)
          .json({
            message:
              "Auction must be ended and have a winner to be marked as paid.",
          });
      }

      auction.isPaid = true; // Mark as paid (assuming 'isPaid' field in model)
      await auction.save();

      const updatedAuction = await AuctionItem.findById(itemId)
        .populate("seller", "username email")
        .populate("winner", "username email")
        .populate("bidHistory.bidder", "username email");

      io.to(itemId).emit("auctionUpdated", updatedAuction);
      io.emit("auctionUpdated", updatedAuction);

      res.json({
        message: "Item marked as paid successfully!",
        auction: updatedAuction,
      });
    } catch (error) {
      console.error("Error marking item as paid:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  // --- GENERIC GET BY ID ROUTE (MUST BE LAST AMONG GETs) ---
  // @desc    Get a single auction item by ID
  // @route   GET /api/auctions/:id
  // @access  Public
  router.get("/:id", async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res
          .status(400)
          .json({ message: "Invalid auction item ID format." });
      }

      const item = await AuctionItem.findById(req.params.id)
        .populate("seller", "username email")
        .populate("bidHistory.bidder", "username email")
        .populate("winner", "username email");

      if (!item) {
        return res.status(404).json({ message: "Auction item not found" });
      }
      res.json(item);
    } catch (error) {
      console.error("Error fetching single auction item:", error);
      if (error.kind === "ObjectId") {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });

  return router;
};
