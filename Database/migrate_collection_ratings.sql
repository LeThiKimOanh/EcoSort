-- Người dân đánh giá dịch vụ của người thu gom sau khi đơn đã có biên lai.
-- Mỗi biên lai chỉ được một đánh giá. Chạy file này một lần trên database EcoSort.

CREATE TABLE IF NOT EXISTS collection_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL UNIQUE REFERENCES collection_transactions(id) ON DELETE CASCADE,
  post_id UUID NOT NULL UNIQUE REFERENCES collection_posts(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  collector_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stars SMALLINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collection_ratings_collector
  ON collection_ratings (collector_id, created_at DESC);
