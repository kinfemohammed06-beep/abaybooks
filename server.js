require("dotenv").config();
const express = require("express");
const path = require("path");
const cors = require("cors");
const { initDb } = require("./db/database");

const booksRouter = require("./routes/books");
const ordersRouter = require("./routes/orders");
const adminRouter = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database & tables (with zero-crash guarantee)
try {
  initDb();
} catch (err) {
  console.error("[Server] DB initialization warning:", err.message);
}

// Middlewares
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// API Routes
app.use("/api/books", booksRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/admin", adminRouter);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Abay Books API", timestamp: new Date().toISOString() });
});

// Admin panel direct link
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

// Serve frontend static files
app.use(express.static(path.join(__dirname)));

// 404 handler for API routes (ensures API callers always receive JSON, never index.html)
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Catch-all for SPA/client routing
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Start Server
app.listen(PORT, () => {
  console.log("==================================================");
  console.log(`🚀 Abay Books Server running on port ${PORT}`);
  console.log(`🌐 Public Website: http://localhost:${PORT}`);
  console.log(`🛡️  Admin Panel:   http://localhost:${PORT}/admin`);
  console.log(`🔑 Default Admin:  ${process.env.ADMIN_EMAIL || "admin@abaybooks.com"}`);
  console.log("==================================================");
});
