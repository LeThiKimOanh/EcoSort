-- EcoSort: bổ sung biểu giá tham khảo cho từng vật liệu.
-- Chạy một lần trên đúng database của môi trường phát triển.
ALTER TABLE waste_items
  ADD COLUMN IF NOT EXISTS min_price NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS max_price NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS unit VARCHAR(30),
  ADD COLUMN IF NOT EXISTS price_updated_at TIMESTAMP WITHOUT TIME ZONE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'waste_items_price_range_check'
      AND conrelid = 'waste_items'::regclass
  ) THEN
    ALTER TABLE waste_items
      ADD CONSTRAINT waste_items_price_range_check
      CHECK (min_price IS NULL OR max_price IS NULL OR min_price <= max_price);
  END IF;
END $$;
