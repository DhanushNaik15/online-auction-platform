// backend/server.js
console.log("Starting server.js execution...");
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path"); // <--- This is imported for path.join

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3002",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(
  cors({
    origin: "http://localhost:3002",
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);
app.use(express.json());

// --- CRUCIAL LINE FOR SERVING UPLOADED IMAGES ---
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // <--- This line serves files from the 'uploads' folder
// --- END CRUCIAL LINE ---

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Routes
app.get("/", (req, res) => {
  res.send("API is running...");
});

// Socket.io connection handling (basic setup)
io.on("connection", (socket) => {
  console.log(`User Connected: ${socket.id}`);

  socket.on("joinAuctionRoom", (auctionId) => {
    socket.join(auctionId);
    console.log(`User ${socket.id} joined room ${auctionId}`);
  });

  socket.on("leaveAuctionRoom", (auctionId) => {
    socket.leave(auctionId);
    console.log(`User ${socket.id} left room ${auctionId}`);
  });

  socket.on("disconnect", () => {
    console.log(`User Disconnected: ${socket.id}`);
  });
});

// --- Import and use authentication routes ---
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// --- Import and use auction routes ---
const auctionRoutes = require("./routes/auctionRoutes")(io);
app.use("/api/auctions", auctionRoutes);

// --- Auction Ending Logic ---
const AuctionItem = require("./models/AuctionItem");

const checkAndEndAuctions = async () => {
  try {
    const endedAuctions = await AuctionItem.find({
      auctionEnds: { $lte: new Date() },
      isActive: true,
    }).populate("bidHistory.bidder", "username email");

    if (endedAuctions.length > 0) {
      console.log(`Found ${endedAuctions.length} auction(s) to end.`);
    }

    for (const auction of endedAuctions) {
      auction.isActive = false;

      if (auction.bidHistory.length > 0) {
        const winnerBid = auction.bidHistory[auction.bidHistory.length - 1];
        auction.winner = winnerBid.bidder._id;
        console.log(
          `Auction "${auction.title}" ended. Winner: ${
            winnerBid.bidder.username
          } with $${winnerBid.amount.toFixed(2)}`
        );
      } else {
        auction.winner = null;
        console.log(`Auction "${auction.title}" ended with no bids.`);
      }

      await auction.save();

      const updatedAuction = await AuctionItem.findById(auction._id)
        .populate("seller", "username email")
        .populate("winner", "username email")
        .populate("bidHistory.bidder", "username email");

      io.to(auction._id.toString()).emit("auctionEnded", updatedAuction);
      io.emit("auctionUpdated", updatedAuction);
    }
  } catch (error) {
    console.error("Error in auction ending job:", error);
  }
};

const AUCTION_CHECK_INTERVAL = 30 * 1000;
setInterval(checkAndEndAuctions, AUCTION_CHECK_INTERVAL);

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
