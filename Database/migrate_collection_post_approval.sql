-- Thêm cột duyệt bài của admin (approval_status) và trạng thái luồng thu gom (collection_status)
-- cho bảng collection_posts. Chạy được nhiều lần (idempotent).
--
-- Chạy trong pgAdmin 4: mở Query Tool trên database EcoSort, dán toàn bộ file này rồi bấm Execute.
--
-- Bài đăng ĐÃ CÓ trước khi chạy file này được coi là đã duyệt (APPROVED) để không biến mất
-- khỏi app; riêng bài có status 'Rejected' được đánh dấu REJECTED.
-- Bài đăng MỚI sau đó mặc định PENDING và cần admin bấm "Duyệt".
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'collection_posts'
      AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE public.collection_posts
      ADD COLUMN approval_status VARCHAR(30);

    UPDATE public.collection_posts
    SET approval_status = CASE
      WHEN UPPER(COALESCE(status, '')) = 'REJECTED' THEN 'REJECTED'
      ELSE 'APPROVED'
    END;

    ALTER TABLE public.collection_posts
      ALTER COLUMN approval_status SET DEFAULT 'PENDING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'collection_posts'
      AND column_name = 'collection_status'
  ) THEN
    ALTER TABLE public.collection_posts
      ADD COLUMN collection_status VARCHAR(30);

    UPDATE public.collection_posts
    SET collection_status = CASE UPPER(COALESCE(status, ''))
      WHEN 'COLLECTING' THEN 'COLLECTING'
      WHEN 'ASSIGNED' THEN 'COLLECTING'
      WHEN 'COLLECTED' THEN 'COLLECTING'
      WHEN 'COMPLETED' THEN 'COMPLETED'
      WHEN 'CANCELLED' THEN 'CANCELLED'
      WHEN 'REJECTED' THEN 'CANCELLED'
      ELSE 'WAITING_COLLECTOR'
    END;

    ALTER TABLE public.collection_posts
      ALTER COLUMN collection_status SET DEFAULT 'WAITING_COLLECTOR';
  END IF;
END $$;

ALTER TABLE public.collection_posts
  DROP CONSTRAINT IF EXISTS collection_posts_approval_check;
ALTER TABLE public.collection_posts
  ADD CONSTRAINT collection_posts_approval_check
  CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'));

ALTER TABLE public.collection_posts
  DROP CONSTRAINT IF EXISTS collection_posts_collection_check;
ALTER TABLE public.collection_posts
  ADD CONSTRAINT collection_posts_collection_check
  CHECK (collection_status IN ('WAITING_COLLECTOR', 'COLLECTING', 'COMPLETED', 'CANCELLED'));

COMMIT;
