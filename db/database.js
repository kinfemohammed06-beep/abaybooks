const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");

let dbType = null; // 'sqlite' or 'json'
let sqliteDb = null;

const dbFile = path.join(__dirname, "..", "abay_books.db");
const jsonStoreFile = path.join(__dirname, "data_store.json");
const catalogSeed = require("./catalog-seed.json");

// Columns added after the original schema; applied via lightweight migration so
// existing SQLite databases keep working without being recreated.
const BOOK_EXTRA_COLUMNS = [
  { name: "rating", def: "REAL DEFAULT 4.8" },
  { name: "is_featured", def: "INTEGER DEFAULT 0" },
  { name: "is_bestseller", def: "INTEGER DEFAULT 0" },
  { name: "original_price", def: "REAL" },
  { name: "language_json", def: "TEXT" }
];

// Helper: safe JSON parse
function safeJsonParse(val, fallback) {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

const assetsBooksDir = path.join(__dirname, "..", "assets", "books");

function saveBase64Image(dataUri, prefix) {
  if (!dataUri || typeof dataUri !== "string" || !dataUri.startsWith("data:image/")) {
    return dataUri;
  }
  const match = dataUri.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!match) return dataUri;

  const rawExt = match[1].toLowerCase();
  const ext = rawExt === "jpeg" ? "jpg" : (rawExt === "svg+xml" ? "svg" : (rawExt === "png" ? "png" : "jpg"));
  const safePrefix = String(prefix || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${safePrefix}.${ext}`;
  if (!fs.existsSync(assetsBooksDir)) {
    fs.mkdirSync(assetsBooksDir, { recursive: true });
  }
  const filePath = path.join(assetsBooksDir, filename);
  try {
    fs.writeFileSync(filePath, Buffer.from(match[2], "base64"));
    return `assets/books/${filename}`;
  } catch (e) {
    console.error("[DB] Failed to save image to disk:", e.message);
    return dataUri;
  }
}

// -------------------------------------------------------------
// 1. Database Engine Initialization (SQLite with JSON Fallback)
// -------------------------------------------------------------
function initEngine() {
  if (dbType) return;

  // Try native SQLite (Node 22+)
  try {
    const { DatabaseSync } = require("node:sqlite");
    sqliteDb = new DatabaseSync(dbFile);
    dbType = "sqlite";
    console.log("[DB] Using Node.js native SQLite engine.");
    return;
  } catch (e) {
    // try better-sqlite3
    try {
      const BetterSqlite3 = require("better-sqlite3");
      sqliteDb = new BetterSqlite3(dbFile);
      dbType = "sqlite";
      console.log("[DB] Using better-sqlite3 SQLite engine.");
      return;
    } catch (err) {
      console.warn("[DB] SQLite native engines unavailable (Node version or build tools). Falling back to Pure JS JSON Store.");
    }
  }

  // Fallback: Pure JSON file storage (works on ANY Node version, zero dependencies)
  dbType = "json";
  if (!fs.existsSync(jsonStoreFile)) {
    fs.writeFileSync(
      jsonStoreFile,
      JSON.stringify({ books: [], orders: [], admins: [] }, null, 2),
      "utf8"
    );
  }
  console.log("[DB] Using resilient Pure JavaScript JSON Data Store.");
}

function getDatabase() {
  initEngine();
  return sqliteDb;
}

// -------------------------------------------------------------
// 2. JSON Store Helper Functions
// -------------------------------------------------------------
function readJsonStore() {
  initEngine();
  try {
    if (!fs.existsSync(jsonStoreFile)) {
      return { books: [], orders: [], admins: [] };
    }
    return JSON.parse(fs.readFileSync(jsonStoreFile, "utf8"));
  } catch (e) {
    console.error("[DB] JSON store read error:", e.message);
    return { books: [], orders: [], admins: [] };
  }
}

function writeJsonStore(data) {
  try {
    fs.writeFileSync(jsonStoreFile, JSON.stringify(data, null, 2), "utf8");
  } catch (e) {
    console.error("[DB] JSON store write error:", e.message);
  }
}

// -------------------------------------------------------------
// 3. Database Initialization & Seeding
// -------------------------------------------------------------
function ensureBookColumns() {
  try {
    const cols = sqliteDb.prepare("PRAGMA table_info(books)").all().map(c => c.name);
    BOOK_EXTRA_COLUMNS.forEach(col => {
      if (!cols.includes(col.name)) {
        sqliteDb.exec(`ALTER TABLE books ADD COLUMN ${col.name} ${col.def}`);
      }
    });
  } catch (err) {
    console.error("[DB] Book column migration error:", err.message);
  }
}

function seedCatalog() {
  try {
    if (dbType !== "sqlite" && dbType !== "json") return;
    const existing = dbType === "sqlite"
      ? sqliteDb.prepare("SELECT COUNT(*) AS c FROM books").get().c || 0
      : (readJsonStore().books || []).length;

    if (existing > 0 || !Array.isArray(catalogSeed) || catalogSeed.length === 0) return;

    let seeded = 0;
    catalogSeed.forEach(b => {
      try {
        booksRepo.insert({ ...b, status: "approved" });
        seeded++;
      } catch (e) {
        console.error("[DB] Failed to seed book:", b.id, e.message);
      }
    });
    if (seeded > 0) {
      console.log(`[DB] Seeded ${seeded} books from catalog into the database.`);
    }
  } catch (err) {
    console.error("[DB] Catalog seeding error:", err.message);
  }
}

function initDb() {
  initEngine();

  const defaultEmail = process.env.ADMIN_EMAIL || "admin@abaybooks.com";
  const defaultPassword = process.env.ADMIN_PASSWORD || "admin12345";
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(defaultPassword, salt);

  if (dbType === "sqlite") {
    const sqlPath = path.join(__dirname, "init.sql");
    if (fs.existsSync(sqlPath)) {
      const schemaSql = fs.readFileSync(sqlPath, "utf8");
      sqliteDb.exec(schemaSql);
    }

    ensureBookColumns();

    // Seed default admin account
    try {
      const adminCheck = sqliteDb.prepare("SELECT COUNT(*) as count FROM admins").get();
      if (adminCheck && adminCheck.count === 0) {
        sqliteDb.prepare("INSERT INTO admins (email, password_hash, role) VALUES (?, ?, ?)").run(
          defaultEmail,
          passwordHash,
          "superadmin"
        );
        console.log(`[DB] Seeded default admin account: ${defaultEmail}`);
      }
    } catch (err) {
      console.error("[DB] Admin seed error:", err.message);
    }
  } else {
    // JSON Store Mode
    const data = readJsonStore();
    let updated = false;

    // Seed admin
    if (!data.admins || data.admins.length === 0) {
      data.admins = [
        {
          id: 1,
          email: defaultEmail,
          password_hash: passwordHash,
          role: "superadmin",
          created_at: new Date().toISOString()
        }
      ];
      updated = true;
      console.log(`[DB] Seeded default admin account into JSON store: ${defaultEmail}`);
    }

    if (!data.books) {
      data.books = [];
      updated = true;
    }

    if (!data.orders) {
      data.orders = [];
      updated = true;
    }

    if (updated) {
      writeJsonStore(data);
    }
  }

  seedCatalog();
}

// Transform SQLite row to frontend Book structure
function rowToBook(row) {
  if (!row) return null;

  let images = [];
  try {
    images = row.images_json ? JSON.parse(row.images_json) : [];
  } catch (e) {
    images = [];
  }

  let social = {};
  try {
    social = row.seller_social_json ? JSON.parse(row.seller_social_json) : {};
  } catch (e) {
    social = {};
  }

  let authorObj = { en: "", am: "" };
  try {
    if (typeof row.author === "string" && row.author.trim().startsWith("{")) {
      authorObj = JSON.parse(row.author);
    } else {
      authorObj = { en: row.author || "", am: row.author || "" };
    }
  } catch (e) {
    authorObj = { en: row.author || "", am: row.author || "" };
  }

  return {
    id: row.id,
    title: {
      en: row.title_en,
      am: row.title_am
    },
    author: authorObj,
    category: row.category,
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    rating: row.rating != null ? Number(row.rating) : 4.8,
    isFeatured: !!row.is_featured,
    isBestseller: !!row.is_bestseller,
    language: safeJsonParse(row.language_json, { en: "Amharic", am: "አማርኛ" }),
    condition: row.condition,
    pages: Number(row.pages) || 0,
    publishedYear: row.published_year || "",
    isbn: row.isbn || "",
    coverImage: row.cover_image || "assets/books/fikir_eske_meqabir.svg",
    images: images,
    synopsis: {
      en: row.synopsis_en || "",
      am: row.synopsis_am || ""
    },
    seller: {
      name: row.seller_name,
      nameAm: row.seller_name,
      phone: row.seller_phone,
      telegram: row.seller_telegram || "",
      location: row.seller_location || "",
      social: social,
      isOfficial: !!(row.seller_name && (row.seller_name.includes("Abay") || row.seller_name.includes("ዓባይ")))
    },
    status: row.status,
    createdAt: row.created_at
  };
}

// -------------------------------------------------------------
// 4. Books Repository (Unified for SQLite and JSON Store)
// -------------------------------------------------------------
const booksRepo = {
  getApproved() {
    initEngine();
    if (dbType === "sqlite") {
      const rows = sqliteDb.prepare("SELECT * FROM books WHERE status = 'approved' ORDER BY created_at DESC").all();
      return rows.map(rowToBook);
    } else {
      const data = readJsonStore();
      return (data.books || []).filter(b => b.status === "approved");
    }
  },

  getAll(status) {
    initEngine();
    if (dbType === "sqlite") {
      if (status && status !== "all") {
        const rows = sqliteDb.prepare("SELECT * FROM books WHERE status = ? ORDER BY created_at DESC").all(status);
        return rows.map(rowToBook);
      }
      const rows = sqliteDb.prepare("SELECT * FROM books ORDER BY created_at DESC").all();
      return rows.map(rowToBook);
    } else {
      const data = readJsonStore();
      if (status && status !== "all") {
        return (data.books || []).filter(b => b.status === status);
      }
      return data.books || [];
    }
  },

  getStats() {
    initEngine();
    const stats = { total: 0, pending: 0, approved: 0, rejected: 0 };
    if (dbType === "sqlite") {
      const rows = sqliteDb.prepare("SELECT status, COUNT(*) as count FROM books GROUP BY status").all();
      rows.forEach(r => {
        if (stats[r.status] !== undefined) stats[r.status] = r.count;
        stats.total += r.count;
      });
    } else {
      const data = readJsonStore();
      (data.books || []).forEach(b => {
        const s = b.status || "pending";
        if (stats[s] !== undefined) stats[s] = (stats[s] || 0) + 1;
        stats.total += 1;
      });
    }
    return stats;
  },

  getById(id) {
    initEngine();
    if (dbType === "sqlite") {
      const row = sqliteDb.prepare("SELECT * FROM books WHERE id = ?").get(id);
      return rowToBook(row);
    } else {
      const data = readJsonStore();
      return (data.books || []).find(b => b.id === id) || null;
    }
  },

  insert(book) {
    initEngine();
    const bookId = book.id || ("abay-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1000));
    
    // Convert base64 images to lightweight disk paths
    let coverImg = book.coverImage || (Array.isArray(book.images) && book.images[0]) || "assets/books/fikir_eske_meqabir.svg";
    coverImg = saveBase64Image(coverImg, `book_cover_${bookId}`);

    let imagesList = [];
    if (Array.isArray(book.images) && book.images.length > 0) {
      imagesList = book.images.map((img, idx) => saveBase64Image(img, `book_img_${bookId}_${idx}`));
    } else if (coverImg) {
      imagesList = [coverImg];
    }

    if (dbType === "sqlite") {
      const stmt = sqliteDb.prepare(`
        INSERT INTO books (
          id, title_en, title_am, author, category, price, condition,
          pages, published_year, isbn, cover_image, images_json,
          synopsis_en, synopsis_am, seller_name, seller_phone,
          seller_telegram, seller_location, seller_social_json, status,
          rating, is_featured, is_bestseller, original_price, language_json
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?
        )
      `);

      stmt.run(
        bookId,
        book.title?.en || book.titleEn || "",
        book.title?.am || book.titleAm || "",
        typeof book.author === "object" && book.author !== null ? JSON.stringify(book.author) : String(book.author || ""),
        book.category || "other",
        Number(book.price) || 0,
        book.condition || "good",
        Number(book.pages) || 0,
        book.publishedYear || "",
        book.isbn || "",
        coverImg,
        JSON.stringify(imagesList),
        book.synopsis?.en || book.synopsisEn || "",
        book.synopsis?.am || book.synopsisAm || "",
        book.seller?.name || book.sellerName || "",
        book.seller?.phone || book.sellerPhone || "",
        book.seller?.telegram || book.sellerTelegram || "",
        book.seller?.location || book.sellerLocation || "",
        JSON.stringify(book.seller?.social || {}),
        book.status || "pending",
        book.rating != null ? Number(book.rating) : 4.8,
        book.isFeatured ? 1 : 0,
        book.isBestseller ? 1 : 0,
        book.originalPrice != null ? Number(book.originalPrice) : null,
        JSON.stringify(book.language || {})
      );

      return this.getById(bookId);
    } else {
      const data = readJsonStore();
      const newBook = {
        id: bookId,
        title: {
          en: book.title?.en || book.titleEn || "",
          am: book.title?.am || book.titleAm || ""
        },
        author: typeof book.author === "object" && book.author !== null
          ? book.author
          : { en: String(book.author || ""), am: String(book.author || "") },
        category: book.category || "other",
        price: Number(book.price) || 0,
        originalPrice: book.originalPrice != null ? Number(book.originalPrice) : undefined,
        rating: book.rating != null ? Number(book.rating) : 4.8,
        isFeatured: !!book.isFeatured,
        isBestseller: !!book.isBestseller,
        language: book.language || { en: "Amharic", am: "አማርኛ" },
        condition: book.condition || "good",
        pages: Number(book.pages) || 0,
        publishedYear: book.publishedYear || "",
        isbn: book.isbn || "",
        coverImage: coverImg,
        images: imagesList,
        synopsis: {
          en: book.synopsis?.en || book.synopsisEn || "",
          am: book.synopsis?.am || book.synopsisAm || ""
        },
        seller: {
          name: book.seller?.name || book.sellerName || "Abay Books (Official)",
          nameAm: book.seller?.nameAm || "ዓባይ መጽሐፍት (ዋና መደብር)",
          phone: book.seller?.phone || book.sellerPhone || "0954987935",
          telegram: book.seller?.telegram || book.sellerTelegram || "@Abaybook1",
          location: book.seller?.location || book.sellerLocation || "Addis Ababa",
          social: book.seller?.social || {},
          isOfficial: !!(book.seller?.name && (book.seller.name.includes("Abay") || book.seller.name.includes("ዓባይ")))
        },
        status: book.status || "pending",
        createdAt: new Date().toISOString()
      };

      data.books = data.books || [];
      const idx = data.books.findIndex(b => b.id === newBook.id);
      if (idx >= 0) {
        data.books[idx] = newBook;
      } else {
        data.books.unshift(newBook);
      }

      writeJsonStore(data);
      return newBook;
    }
  },

  updateStatus(id, status) {
    initEngine();
    if (dbType === "sqlite") {
      sqliteDb.prepare("UPDATE books SET status = ? WHERE id = ?").run(status, id);
      return this.getById(id);
    } else {
      const data = readJsonStore();
      const book = (data.books || []).find(b => b.id === id);
      if (book) {
        book.status = status;
        writeJsonStore(data);
      }
      return book || null;
    }
  },

  delete(id) {
    initEngine();
    if (dbType === "sqlite") {
      const book = this.getById(id);
      sqliteDb.prepare("DELETE FROM books WHERE id = ?").run(id);
      return book;
    } else {
      const data = readJsonStore();
      const book = (data.books || []).find(b => b.id === id);
      if (book) {
        data.books = data.books.filter(b => b.id !== id);
        writeJsonStore(data);
      }
      return book || null;
    }
  }
};

// -------------------------------------------------------------
// 5. Orders Repository (Unified for SQLite and JSON Store)
// -------------------------------------------------------------
const ordersRepo = {
  getAll() {
    initEngine();
    if (dbType === "sqlite") {
      const rows = sqliteDb.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
      return rows.map(row => ({
        ...row,
        items: safeJsonParse(row.items_json, [])
      }));
    } else {
      const data = readJsonStore();
      return (data.orders || []).sort((a, b) => new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt));
    }
  },

  getById(id) {
    initEngine();
    if (dbType === "sqlite") {
      const row = sqliteDb.prepare("SELECT * FROM orders WHERE id = ?").get(id);
      if (!row) return null;
      return {
        ...row,
        items: safeJsonParse(row.items_json, [])
      };
    } else {
      const data = readJsonStore();
      return (data.orders || []).find(o => o.id === id || o.orderId === id) || null;
    }
  },

  insert(order) {
    initEngine();
    const orderId = order.orderId || order.id;

    if (dbType === "sqlite") {
      const stmt = sqliteDb.prepare(`
        INSERT INTO orders (
          id, customer_name, customer_phone, customer_subcity, customer_address,
          customer_notes, items_json, subtotal, delivery_fee, total,
          payment_method, transaction_ref, status, created_at
        ) VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?
        )
      `);

      stmt.run(
        orderId,
        order.customer?.name || order.customer?.fullName || order.customer_name || "",
        order.customer?.phone || order.customer_phone || "",
        order.customer?.subCity || order.customer?.subcity || order.customer_subcity || "",
        order.customer?.address || order.customer?.deliveryAddress || order.customer_address || "",
        order.customer?.notes || order.customer_notes || "",
        JSON.stringify(order.items || []),
        Number(order.pricing?.subtotal || order.subtotal || 0),
        Number(order.pricing?.deliveryFee || order.delivery_fee || 0),
        Number(order.pricing?.total || order.total || 0),
        order.payment?.method || order.payment_method || "telebirr",
        order.payment?.transactionRef || order.transaction_ref || "",
        order.status || "PENDING",
        order.createdAt || new Date().toISOString()
      );

      return this.getById(orderId);
    } else {
      const data = readJsonStore();
      const newOrder = {
        id: orderId,
        orderId: orderId,
        customer_name: order.customer?.name || order.customer?.fullName || order.customer_name || "",
        customer_phone: order.customer?.phone || order.customer_phone || "",
        customer_subcity: order.customer?.subCity || order.customer?.subcity || order.customer_subcity || "",
        customer_address: order.customer?.address || order.customer?.deliveryAddress || order.customer_address || "",
        customer_notes: order.customer?.notes || order.customer_notes || "",
        items: order.items || [],
        subtotal: Number(order.pricing?.subtotal || order.subtotal || 0),
        delivery_fee: Number(order.pricing?.deliveryFee || order.delivery_fee || 0),
        total: Number(order.pricing?.total || order.total || 0),
        payment_method: order.payment?.method || order.payment_method || "telebirr",
        transaction_ref: order.payment?.transactionRef || order.transaction_ref || "",
        status: order.status || "PENDING",
        created_at: order.createdAt || new Date().toISOString()
      };

      data.orders = data.orders || [];
      data.orders.unshift(newOrder);
      writeJsonStore(data);
      return newOrder;
    }
  },

  updateStatus(id, status) {
    initEngine();
    if (dbType === "sqlite") {
      sqliteDb.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
      return this.getById(id);
    } else {
      const data = readJsonStore();
      const order = (data.orders || []).find(o => o.id === id || o.orderId === id);
      if (order) {
        order.status = status;
        writeJsonStore(data);
      }
      return order || null;
    }
  }
};

// -------------------------------------------------------------
// 6. Admins Repository (Unified for SQLite and JSON Store)
// -------------------------------------------------------------
const adminsRepo = {
  getByEmail(email) {
    initEngine();
    const cleanEmail = (email || "").trim().toLowerCase();
    if (dbType === "sqlite") {
      return sqliteDb.prepare("SELECT * FROM admins WHERE LOWER(email) = ?").get(cleanEmail);
    } else {
      const data = readJsonStore();
      return (data.admins || []).find(a => (a.email || "").toLowerCase() === cleanEmail) || null;
    }
  },

  getById(id) {
    initEngine();
    if (dbType === "sqlite") {
      return sqliteDb.prepare("SELECT id, email, role, created_at FROM admins WHERE id = ?").get(id);
    } else {
      const data = readJsonStore();
      const admin = (data.admins || []).find(a => a.id == id);
      if (!admin) return null;
      return { id: admin.id, email: admin.email, role: admin.role, created_at: admin.created_at };
    }
  },

  getWithHash(id) {
    initEngine();
    if (dbType === "sqlite") {
      return sqliteDb.prepare("SELECT * FROM admins WHERE id = ?").get(id);
    } else {
      const data = readJsonStore();
      return (data.admins || []).find(a => a.id == id) || null;
    }
  },

  updatePassword(id, newHash) {
    initEngine();
    if (dbType === "sqlite") {
      sqliteDb.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").run(newHash, id);
      return true;
    } else {
      const data = readJsonStore();
      const admin = (data.admins || []).find(a => a.id == id);
      if (admin) {
        admin.password_hash = newHash;
        writeJsonStore(data);
        return true;
      }
      return false;
    }
  }
};

module.exports = {
  getDatabase,
  initDb,
  booksRepo,
  ordersRepo,
  adminsRepo
};
