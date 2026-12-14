CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_am TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  condition TEXT DEFAULT 'good',
  pages INTEGER DEFAULT 0,
  published_year TEXT,
  isbn TEXT,
  cover_image TEXT,
  images_json TEXT,
  synopsis_en TEXT,
  synopsis_am TEXT,
  seller_name TEXT NOT NULL,
  seller_phone TEXT NOT NULL,
  seller_telegram TEXT,
  seller_location TEXT,
seller_social_json TEXT,
  status TEXT DEFAULT 'pending',
  rating REAL DEFAULT 4.8,
  is_featured INTEGER DEFAULT 0,
  is_bestseller INTEGER DEFAULT 0,
  original_price REAL,
  language_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_subcity TEXT,
  customer_address TEXT,
  customer_notes TEXT,
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  delivery_fee REAL NOT NULL,
  total REAL NOT NULL,
  payment_method TEXT NOT NULL,
  transaction_ref TEXT,
  status TEXT DEFAULT 'PENDING',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
