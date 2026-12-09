-- Makinship v2.0 multipurpose schema reference.
-- Applied automatically and idempotently by ensureSchema() in the Worker.

ALTER TABLE products ADD COLUMN product_type TEXT NOT NULL DEFAULT 'affiliate';
ALTER TABLE products ADD COLUMN slug TEXT;
ALTER TABLE products ADD COLUMN description TEXT;
ALTER TABLE products ADD COLUMN compare_price INTEGER;
ALTER TABLE products ADD COLUMN platform_label TEXT;
ALTER TABLE products ADD COLUMN delivery_type TEXT;
ALTER TABLE products ADD COLUMN digital_file_key TEXT;
ALTER TABLE products ADD COLUMN digital_file_name TEXT;
ALTER TABLE products ADD COLUMN digital_file_size INTEGER;
ALTER TABLE products ADD COLUMN digital_file_mime TEXT;
ALTER TABLE products ADD COLUMN digital_external_url TEXT;
ALTER TABLE products ADD COLUMN digital_note TEXT;
ALTER TABLE products ADD COLUMN download_limit INTEGER NOT NULL DEFAULT 5;
ALTER TABLE products ADD COLUMN download_expiry_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE products ADD COLUMN sales_count INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug) WHERE slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type, status);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  product_snapshot TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  buyer_note TEXT,
  base_amount INTEGER NOT NULL,
  unique_code INTEGER NOT NULL DEFAULT 0,
  payable_amount INTEGER NOT NULL,
  qris_payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  proof_image_key TEXT,
  email_sent_at INTEGER,
  email_error TEXT,
  paid_at INTEGER,
  verified_by TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_status_amount ON orders(status, payable_amount, expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS download_tokens (
  token_hash TEXT PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  max_downloads INTEGER NOT NULL DEFAULT 5,
  download_count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_download_tokens_order ON download_tokens(order_id);

CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY,
  donation_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  supporter_name TEXT NOT NULL,
  supporter_email TEXT,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  message TEXT,
  creator_reply TEXT,
  base_amount INTEGER NOT NULL,
  unique_code INTEGER NOT NULL DEFAULT 0,
  payable_amount INTEGER NOT NULL,
  qris_payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  is_public INTEGER NOT NULL DEFAULT 1,
  proof_image_key TEXT,
  email_sent_at INTEGER,
  paid_at INTEGER,
  verified_by TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_donations_status_amount ON donations(status, payable_amount, expires_at);
CREATE INDEX IF NOT EXISTS idx_donations_paid ON donations(status, is_public, paid_at DESC);

CREATE TABLE IF NOT EXISTS donation_milestones (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  target_amount INTEGER NOT NULL,
  starting_amount INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_notifications (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  raw_title TEXT,
  raw_body TEXT NOT NULL,
  parsed_amount INTEGER,
  matched_type TEXT,
  matched_id INTEGER,
  fingerprint TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT NOT NULL,
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits ON rate_limits(bucket, ip, at);
