CREATE TABLE IF NOT EXISTS collector_subscription_adjustment_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  adjusted_by VARCHAR(255) NOT NULL,
  reason TEXT NOT NULL,
  old_starts_at TIMESTAMPTZ NOT NULL,
  old_ends_at TIMESTAMPTZ NOT NULL,
  new_starts_at TIMESTAMPTZ NOT NULL,
  new_ends_at TIMESTAMPTZ NOT NULL,
  adjusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_collector_subscription_adjustment_dates
    CHECK (new_ends_at > new_starts_at)
);

CREATE INDEX IF NOT EXISTS idx_collector_subscription_adjustments_user_time
  ON collector_subscription_adjustment_logs(user_id, adjusted_at DESC);
