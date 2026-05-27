-- Ẩn đơn hoàn tất khỏi lịch sử người dân / người thu gom (không xóa dữ liệu gốc)
ALTER TABLE collection_posts
  ADD COLUMN IF NOT EXISTS owner_hidden_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS collector_hidden_at TIMESTAMPTZ;
