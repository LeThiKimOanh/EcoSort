-- Bài chủ động xóa khỏi bảng tin vẫn giữ trong lịch sử (deleted_at).
ALTER TABLE collection_posts
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_collection_posts_deleted_at
  ON collection_posts (deleted_at)
  WHERE deleted_at IS NOT NULL;
