-- EcoSort: danh mục phế liệu tổng thể, độc lập với danh sách nhận diện AI.
-- Chạy một lần trên PostgreSQL của dự án. Có thể chạy lại an toàn.

CREATE TABLE IF NOT EXISTS scrap_materials (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category_id INTEGER NULL REFERENCES waste_categories(id) ON DELETE SET NULL,
  waste_item_id INTEGER NULL UNIQUE REFERENCES waste_items(id) ON DELETE SET NULL,
  description TEXT NULL,
  unit VARCHAR(30) NOT NULL DEFAULT 'kg',
  min_price NUMERIC(14, 2) NULL CHECK (min_price IS NULL OR min_price >= 0),
  max_price NUMERIC(14, 2) NULL CHECK (max_price IS NULL OR max_price >= 0),
  image_url TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT scrap_materials_price_range_check
    CHECK (min_price IS NULL OR max_price IS NULL OR min_price <= max_price)
);

CREATE INDEX IF NOT EXISTS idx_scrap_materials_name ON scrap_materials (LOWER(name));
CREATE INDEX IF NOT EXISTS idx_scrap_materials_category_id ON scrap_materials (category_id);
CREATE INDEX IF NOT EXISTS idx_scrap_materials_is_active ON scrap_materials (is_active);

-- Đồng bộ các vật liệu nhận diện đã tồn tại sang danh mục phế liệu.
-- Giá để NULL, không tự tạo giá mẫu. Admin tự nhập giá trong trang quản trị.
INSERT INTO scrap_materials (name, category_id, waste_item_id, description, unit, is_active)
SELECT wi.name, wi.category_id, wi.id, wi.description, 'kg', TRUE
FROM waste_items wi
ON CONFLICT (waste_item_id) DO UPDATE
SET name = EXCLUDED.name,
    category_id = EXCLUDED.category_id,
    description = COALESCE(scrap_materials.description, EXCLUDED.description),
    updated_at = NOW();
