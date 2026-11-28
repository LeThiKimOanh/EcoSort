-- Phiên giao dịch thu gom: người thu gom bấm Đã giao dịch là đơn hoàn tất.
-- Người dân chỉ xem lại biên lai, không cần xác nhận.

CREATE TABLE IF NOT EXISTS collection_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL UNIQUE REFERENCES collection_posts(id) ON DELETE CASCADE,
  collector_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  collector_name VARCHAR(255) NOT NULL,
  collector_phone VARCHAR(30),
  resident_name VARCHAR(255) NOT NULL,
  resident_phone VARCHAR(30),
  address TEXT,
  payment_method VARCHAR(32) NOT NULL DEFAULT 'cash',
  total_amount NUMERIC(14, 2) NOT NULL CHECK (total_amount >= 0),
  status VARCHAR(32) NOT NULL DEFAULT 'completed'
    CHECK (status IN ('completed')),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collection_transactions_collector
  ON collection_transactions (collector_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS idx_collection_transactions_resident
  ON collection_transactions (resident_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS collection_transaction_lines (
  id BIGSERIAL PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES collection_transactions(id) ON DELETE CASCADE,
  scrap_material_id BIGINT NULL REFERENCES scrap_materials(id) ON DELETE SET NULL,
  material_name VARCHAR(150) NOT NULL,
  unit VARCHAR(10) NOT NULL CHECK (unit IN ('kg', 'ta', 'tan')),
  weight NUMERIC(14, 3) NOT NULL CHECK (weight > 0),
  weight_kg NUMERIC(14, 3) NOT NULL CHECK (weight_kg > 0),
  unit_price_vnd NUMERIC(14, 2) NOT NULL CHECK (unit_price_vnd > 0),
  min_price_vnd NUMERIC(14, 2) NULL,
  max_price_vnd NUMERIC(14, 2) NULL,
  line_amount NUMERIC(14, 2) NOT NULL CHECK (line_amount >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_collection_transaction_lines_tx
  ON collection_transaction_lines (transaction_id, sort_order);

CREATE TABLE IF NOT EXISTS collection_transaction_photos (
  id BIGSERIAL PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES collection_transactions(id) ON DELETE CASCADE,
  kind VARCHAR(32) NOT NULL DEFAULT 'scale' CHECK (kind IN ('scale')),
  image_url TEXT NOT NULL,
  uploaded_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collection_transaction_photos_tx
  ON collection_transaction_photos (transaction_id);
