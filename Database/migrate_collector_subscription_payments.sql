CREATE TABLE IF NOT EXISTS collector_subscriptions (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL CHECK (status IN ('TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collector_subscriptions_expiry
  ON collector_subscriptions(status, ends_at);

CREATE TABLE IF NOT EXISTS collector_payments (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  payment_code VARCHAR(40) NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  amount_received INTEGER CHECK (amount_received IS NULL OR amount_received >= 0),
  status VARCHAR(32) NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED', 'PENDING_CONFIRMATION', 'PAID', 'REJECTED')),
  bank_transaction_id VARCHAR(160),
  receipt_url TEXT,
  submitted_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  confirmed_by VARCHAR(255),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collector_payments_user_created
  ON collector_payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_collector_payments_status_created
  ON collector_payments(status, submitted_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_collector_payment_pending_per_user
  ON collector_payments(user_id)
  WHERE status = 'PENDING_CONFIRMATION';

-- Người thu gom đã được duyệt trước khi có gói dịch vụ vẫn nhận 1 tháng dùng thử.
INSERT INTO collector_subscriptions (user_id, status, starts_at, ends_at)
SELECT id, 'TRIAL', NOW(), NOW() + INTERVAL '1 month'
FROM users
WHERE role = 'collector' AND collector_status = 'approved'
ON CONFLICT (user_id) DO NOTHING;
