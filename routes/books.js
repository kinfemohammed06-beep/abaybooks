const express = require("express");
const router = express.Router();
const { booksRepo } = require("../db/database");

// GET /api/books - Get all approved community books (for store catalog)
router.get("/", (req, res) => {
  try {
    const books = booksRepo.getApproved();
    res.json({ success: true, books });
  } catch (err) {
    console.error("[API] Error fetching books:", err);
    res.status(500).json({ error: "Failed to fetch books" });
  }
});

// GET /api/books/:id - Get single book
router.get("/:id", (req, res) => {
  try {
    const book = booksRepo.getById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    res.json({ success: true, book });
  } catch (err) {
    console.error("[API] Error fetching book:", err);
    res.status(500).json({ error: "Failed to fetch book" });
  }
});

// POST /api/books - Submit a book for sale (status defaults to "pending")
router.post("/", (req, res) => {
  try {
    const b = req.body;

    // Validate required fields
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
    const sellerName = (b.seller?.name || b.sellerName || "").trim();
    const sellerPhone = (b.seller?.phone || b.sellerPhone || "").trim();

    if ((!titleEn && !titleAm) || !authorPrimary || isNaN(price) || price <= 0 || !sellerName || !sellerPhone) {
      return res.status(400).json({
        error: "Missing required fields. Title, author, price, seller name, and seller phone are required."
      });
    }

    const bookId = b.id || ("comm-" + Date.now() + "-" + Math.floor(Math.random() * 1000));
    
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
      category: b.category || "other",
      price,
      condition: b.condition || "good",
      pages: Number(b.pages) || 0,
      publishedYear: b.publishedYear || new Date().getFullYear().toString(),
      isbn: b.isbn || ("978-COMM-" + Math.floor(1000 + Math.random() * 9000)),
      coverImage: b.coverImage || (b.images && b.images[0]) || "",
      images: Array.isArray(b.images) ? b.images : (b.coverImage ? [b.coverImage] : []),
      synopsis: {
        en: b.synopsis?.en || b.synopsisEn || "A book listed by a community seller on Abay Books.",
        am: b.synopsis?.am || b.synopsisAm || "ዓባይ መጽሐፍት ላይ ከማህበረሰቡ ሻጭ የቀረበ መጽሐፍ።"
      },
      seller: {
        name: sellerName,
        nameAm: b.seller?.nameAm || sellerName,
        phone: sellerPhone,
        telegram: b.seller?.telegram || b.sellerTelegram || "",
        location: b.seller?.location || b.sellerLocation || "Addis Ababa",
        social: b.seller?.social || {},
        isOfficial: false
      },
      status: "pending" // Admin must approve before it appears on the public store
    };

    const inserted = booksRepo.insert(newBook);
    res.status(201).json({
      success: true,
      book: inserted,
      message: "Book submitted successfully and is pending admin approval."
    });
  } catch (err) {
    console.error("[API] Error inserting book:", err);
    res.status(500).json({ error: "Failed to submit book: " + err.message });
  }
});

module.exports = router;
