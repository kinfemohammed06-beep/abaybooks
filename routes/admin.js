const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/auth");
const { adminsRepo, booksRepo, ordersRepo } = require("../db/database");

const JWT_SECRET = process.env.JWT_SECRET || "abay_books_jwt_secret_key_2026_addis_ababa";

// POST /api/admin/login - Authenticate admin
router.post("/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const admin = adminsRepo.getByEmail(email.trim().toLowerCase());
    if (!admin) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isMatch = bcrypt.compareSync(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (err) {
    console.error("[Admin API] Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/me - Check current admin session
router.get("/me", authMiddleware, (req, res) => {
  const admin = adminsRepo.getById(req.user.id);
  if (!admin) {
    return res.status(404).json({ error: "Admin not found" });
  }
  res.json({ success: true, admin });
});

// GET /api/admin/books - List community books with filtering & counts
router.get("/books", authMiddleware, (req, res) => {
  try {
    const status = req.query.status || "all";
    const books = booksRepo.getAll(status);
    const stats = booksRepo.getStats();

    res.json({ success: true, stats, books });
  } catch (err) {
    console.error("[Admin API] Error fetching books:", err);
    res.status(500).json({ error: "Failed to fetch books: " + err.message });
  }
});

// POST /api/admin/books - Add new book directly from Admin panel (defaults to approved)
router.post("/books", authMiddleware, (req, res) => {
  try {
    const b = req.body;

    const titleEn = (typeof b.title === "object" && b.title ? (b.title.en || "") : (b.titleEn || b.title || "")).trim();
    const titleAm = (typeof b.title === "object" && b.title ? (b.title.am || "") : (b.titleAm || b.title || "")).trim();

    let authorEn = "";
    let authorAm = "";
    if (typeof b.author === "object" && b.author !== null) {
      authorEn = String(b.author.en || "").trim();
      authorAm = String(b.author.am || "").trim();
    } else if (typeof b.author === "string") {
      authorEn = b.author.trim();
      authorAm = String(b.authorAm || b.author).trim();
    }
    const authorPrimary = authorEn || authorAm;

    const price = Number(b.price);
    if ((!titleEn && !titleAm) || !authorPrimary || isNaN(price) || price <= 0) {
      return res.status(400).json({ error: "Title, author, and a valid price are required." });
    }

    const bookId = b.id || ("abay-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1000));

    const newBook = {
      id: bookId,
      title: {
        en: titleEn || titleAm,
        am: titleAm || titleEn
      },
      author: {
        en: authorEn || authorAm,
        am: authorAm || authorEn
      },
      category: b.category || "fiction",
      price,
      condition: b.condition || "new",
      pages: Number(b.pages) || 0,
      publishedYear: b.publishedYear || new Date().getFullYear().toString(),
      isbn: b.isbn || "",
      coverImage: b.coverImage || "assets/books/fikir_eske_meqabir.svg",
      images: Array.isArray(b.images) && b.images.length > 0 ? b.images : (b.coverImage ? [b.coverImage] : []),
      synopsis: {
        en: b.synopsis?.en || b.synopsisEn || "",
        am: b.synopsis?.am || b.synopsisAm || ""
      },
      seller: {
        name: b.seller?.name || "Abay Books (Official)",
        nameAm: b.seller?.nameAm || "ዓባይ መጽሐፍት (ዋና መደብር)",
        phone: b.seller?.phone || "0954987935",
        telegram: b.seller?.telegram || "@Abaybook1",
        location: b.seller?.location || "Addis Ababa",
        social: b.seller?.social || {},
        isOfficial: b.seller?.isOfficial !== undefined ? !!b.seller.isOfficial : true
      },
      status: b.status || "approved" // Admin additions are approved directly
    };

    const inserted = booksRepo.insert(newBook);
    res.status(201).json({
      success: true,
      book: inserted,
      message: "Book added to inventory successfully."
    });
  } catch (err) {
    console.error("[Admin API] Error adding book:", err);
    res.status(500).json({ error: "Failed to add book: " + err.message });
  }
});

// PATCH /api/admin/books/:id/status - Approve or reject book
router.patch("/books/:id/status", authMiddleware, (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ error: "Invalid status value" });
    }

    const updated = booksRepo.updateStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ error: "Book not found" });
    }

    res.json({ success: true, book: updated, message: `Book status changed to ${status}` });
  } catch (err) {
    console.error("[Admin API] Error updating book:", err);
    res.status(500).json({ error: "Failed to update book: " + err.message });
  }
});

// DELETE /api/admin/books/:id - Erase/delete book permanently
router.delete("/books/:id", authMiddleware, (req, res) => {
  try {
    const deleted = booksRepo.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Book not found" });
    }

    res.json({ success: true, book: deleted, message: "Book permanently deleted from database" });
  } catch (err) {
    console.error("[Admin API] Error deleting book:", err);
    res.status(500).json({ error: "Failed to delete book: " + err.message });
  }
});

// GET /api/admin/orders - List customer orders
router.get("/orders", authMiddleware, (req, res) => {
  try {
    const orders = ordersRepo.getAll();
    res.json({ success: true, orders });
  } catch (err) {
    console.error("[Admin API] Error fetching orders:", err);
    res.status(500).json({ error: "Failed to fetch orders: " + err.message });
  }
});

// PATCH /api/admin/orders/:id/status - Update order status
router.patch("/orders/:id/status", authMiddleware, (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: "Status is required" });
    }

    const updated = ordersRepo.updateStatus(req.params.id, status);
    res.json({ success: true, order: updated });
  } catch (err) {
    console.error("[Admin API] Error updating order:", err);
    res.status(500).json({ error: "Failed to update order: " + err.message });
  }
});

// POST /api/admin/change-password - Change admin password
router.post("/change-password", authMiddleware, (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }

    const admin = adminsRepo.getWithHash(req.user.id);
    if (!admin || !bcrypt.compareSync(oldPassword, admin.password_hash)) {
      return res.status(401).json({ error: "Incorrect current password" });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    adminsRepo.updatePassword(req.user.id, newHash);

    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    console.error("[Admin API] Error changing password:", err);
    res.status(500).json({ error: "Failed to change password" });
  }
});

module.exports = router;
