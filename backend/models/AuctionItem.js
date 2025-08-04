// backend/models/AuctionItem.js
const mongoose = require("mongoose");

const auctionItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    images: [
      {
        type: String, // Array of image URLs (local paths from /uploads)
      },
    ],
    startingBid: {
      type: Number,
      required: true,
      min: 0,
    },
    currentBid: {
      type: Number,
      default: 0, // Will be set to startingBid or higher on the first valid bid
    },
    bidHistory: [
      {
        bidder: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        amount: {
          type: Number,
          required: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    auctionEnds: {
      type: Date,
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isPaid: {
      // <--- NEW FIELD: Tracks if the item has been paid for
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      enum: [
        "Electronics",
        "Fashion",
        "Home",
        "Collectibles",
        "Vehicles",
        "Other",
      ],
      default: "Other",
    },
  },
  { timestamps: true }
); // Mongoose adds createdAt and updatedAt fields

const AuctionItem = mongoose.model("AuctionItem", auctionItemSchema);

module.exports = AuctionItem;
