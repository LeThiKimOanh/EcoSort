-- Đăng ký người thu gom: đơn chờ admin duyệt
ALTER TABLE users ADD COLUMN IF NOT EXISTS collector_rejection_reason TEXT;

COMMENT ON COLUMN users.collector_rejection_reason IS 'Lý do từ chối đơn đăng ký thu gom (lần gần nhất)';

CREATE TABLE IF NOT EXISTS collector_applications (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type VARCHAR(200),
  service_area TEXT,
  service_lat DOUBLE PRECISION,
  service_lng DOUBLE PRECISION,
  service_diameter_km DOUBLE PRECISION,
  accepted_category_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_at TIMESTAMPTZ,
  reviewed_by VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collector_app_user ON collector_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_collector_app_status_created ON collector_applications(status, created_at);

-- Mỗi user chỉ một đơn ở trạng thái pending
CREATE UNIQUE INDEX IF NOT EXISTS uq_collector_one_pending_per_user
  ON collector_applications(user_id)
  WHERE status = 'pending';
