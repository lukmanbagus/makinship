export const SCHEMA_VERSION = 2

const BASE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
    ip TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY,
    parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    image_key TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    shopee_url TEXT NOT NULL,
    affiliate_url TEXT,
    shop_id TEXT,
    item_id TEXT,
    title TEXT NOT NULL,
    price INTEGER NOT NULL,
    sold_text TEXT,
    image_key TEXT,
    is_top INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published',
    click_count INTEGER NOT NULL DEFAULT 0,
    last_synced_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id, status)`,
  `CREATE INDEX IF NOT EXISTS idx_products_top ON products(is_top, status)`,
  `CREATE TABLE IF NOT EXISTS clicks (
    product_id INTEGER NOT NULL,
    at INTEGER NOT NULL
  )`,
]

const PRODUCT_V2_COLUMNS: Array<{ name: string; ddl: string }> = [
  {
    name: 'product_type',
    ddl: "ALTER TABLE products ADD COLUMN product_type TEXT NOT NULL DEFAULT 'affiliate'",
  },
  { name: 'slug', ddl: 'ALTER TABLE products ADD COLUMN slug TEXT' },
  { name: 'description', ddl: 'ALTER TABLE products ADD COLUMN description TEXT' },
  {
    name: 'compare_price',
    ddl: 'ALTER TABLE products ADD COLUMN compare_price INTEGER',
  },
  {
    name: 'platform_label',
    ddl: 'ALTER TABLE products ADD COLUMN platform_label TEXT',
  },
  {
    name: 'delivery_type',
    ddl: 'ALTER TABLE products ADD COLUMN delivery_type TEXT',
  },
  {
    name: 'digital_file_key',
    ddl: 'ALTER TABLE products ADD COLUMN digital_file_key TEXT',
  },
  {
    name: 'digital_file_name',
    ddl: 'ALTER TABLE products ADD COLUMN digital_file_name TEXT',
  },
  {
    name: 'digital_file_size',
    ddl: 'ALTER TABLE products ADD COLUMN digital_file_size INTEGER',
  },
  {
    name: 'digital_file_mime',
    ddl: 'ALTER TABLE products ADD COLUMN digital_file_mime TEXT',
  },
  {
    name: 'digital_external_url',
    ddl: 'ALTER TABLE products ADD COLUMN digital_external_url TEXT',
  },
  {
    name: 'digital_note',
    ddl: 'ALTER TABLE products ADD COLUMN digital_note TEXT',
  },
  {
    name: 'download_limit',
    ddl: 'ALTER TABLE products ADD COLUMN download_limit INTEGER NOT NULL DEFAULT 5',
  },
  {
    name: 'download_expiry_days',
    ddl: 'ALTER TABLE products ADD COLUMN download_expiry_days INTEGER NOT NULL DEFAULT 7',
  },
  {
    name: 'sales_count',
    ddl: 'ALTER TABLE products ADD COLUMN sales_count INTEGER NOT NULL DEFAULT 0',
  },
]

const V2_TABLES_AND_INDEXES = [
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug) WHERE slug IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type, status)`,
  `CREATE TABLE IF NOT EXISTS orders (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status_amount ON orders(status, payable_amount, expires_at)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS download_tokens (
    token_hash TEXT PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    max_downloads INTEGER NOT NULL DEFAULT 5,
    download_count INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_download_tokens_order ON download_tokens(order_id)`,
  `CREATE TABLE IF NOT EXISTS donations (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_donations_status_amount ON donations(status, payable_amount, expires_at)`,
  `CREATE INDEX IF NOT EXISTS idx_donations_paid ON donations(status, is_public, paid_at DESC)`,
  `CREATE TABLE IF NOT EXISTS donation_milestones (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    target_amount INTEGER NOT NULL,
    starting_amount INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS payment_notifications (
    id INTEGER PRIMARY KEY,
    source TEXT NOT NULL,
    raw_title TEXT,
    raw_body TEXT NOT NULL,
    parsed_amount INTEGER,
    matched_type TEXT,
    matched_id INTEGER,
    fingerprint TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    bucket TEXT NOT NULL,
    ip TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_rate_limits ON rate_limits(bucket, ip, at)`,
]

const ready = new WeakMap<D1Database, Promise<void>>()

async function applySchema(db: D1Database): Promise<void> {
  await db.batch(BASE_STATEMENTS.map((sql) => db.prepare(sql)))

  // Migrasi idempoten kolom v2 pada tabel products (aman untuk upgrade v1 -> v2)
  const columnsResult = await db
    .prepare('PRAGMA table_info(products)')
    .all<{ name: string }>()
  const existingCols = new Set((columnsResult.results ?? []).map((row) => row.name))

  const alterStatements = PRODUCT_V2_COLUMNS.filter(
    (col) => !existingCols.has(col.name),
  ).map((col) => db.prepare(col.ddl))

  if (alterStatements.length > 0) {
    await db.batch(alterStatements)
  }

  await db.batch(V2_TABLES_AND_INDEXES.map((sql) => db.prepare(sql)))

  await db
    .prepare(
      `INSERT INTO settings (key, value) VALUES ('schema_version', ?1)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value
       WHERE CAST(settings.value AS INTEGER) < CAST(excluded.value AS INTEGER)`,
    )
    .bind(String(SCHEMA_VERSION))
    .run()
}

/**
 * Membuat dan memigrasikan skema secara idempoten pada permintaan pertama tiap isolate.
 * Pengguna tidak perlu menjalankan migrasi manual.
 */
export function ensureSchema(db: D1Database): Promise<void> {
  const existing = ready.get(db)
  if (existing) return existing
  const promise = applySchema(db).catch((error) => {
    ready.delete(db)
    throw error
  })
  ready.set(db, promise)
  return promise
}

export async function getSetting(
  db: D1Database,
  key: string,
): Promise<string | null> {
  const row = await db
    .prepare('SELECT value FROM settings WHERE key = ?1')
    .bind(key)
    .first<{ value: string }>()
  return row?.value ?? null
}

export async function getSettingsMap(
  db: D1Database,
  keys?: string[],
): Promise<Record<string, string>> {
  const map: Record<string, string> = {}
  if (keys && keys.length > 0) {
    const placeholders = keys.map((_, i) => `?${i + 1}`).join(',')
    const rows = await db
      .prepare(`SELECT key, value FROM settings WHERE key IN (${placeholders})`)
      .bind(...keys)
      .all<{ key: string; value: string }>()
    for (const row of rows.results ?? []) map[row.key] = row.value
    return map
  }
  const rows = await db
    .prepare('SELECT key, value FROM settings')
    .all<{ key: string; value: string }>()
  for (const row of rows.results ?? []) map[row.key] = row.value
  return map
}

export async function isInstalled(db: D1Database): Promise<boolean> {
  const installed = await getSetting(db, 'installed')
  if (installed === 'true') return true
  const row = await db
    .prepare('SELECT 1 AS ok FROM users LIMIT 1')
    .first<{ ok: number }>()
  return Boolean(row)
}

/** Menyimpan pengaturan; nilai dirahasiakan tidak pernah ditulis ke log. */
export async function setSetting(
  db: D1Database,
  key: string,
  value: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?1, ?2)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .bind(key, value)
    .run()
}

export async function deleteSetting(
  db: D1Database,
  key: string,
): Promise<void> {
  await db.prepare('DELETE FROM settings WHERE key = ?1').bind(key).run()
}
