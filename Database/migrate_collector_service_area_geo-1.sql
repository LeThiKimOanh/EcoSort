-- Lưu tâm và đường kính vùng phục vụ để admin xem lại vòng trên bản đồ.
ALTER TABLE collector_applications
  ADD COLUMN IF NOT EXISTS service_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS service_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS service_diameter_km DOUBLE PRECISION;

COMMENT ON COLUMN collector_applications.service_lat IS 'Vĩ độ tâm vùng phục vụ người thu gom đã chọn';
COMMENT ON COLUMN collector_applications.service_lng IS 'Kinh độ tâm vùng phục vụ người thu gom đã chọn';
COMMENT ON COLUMN collector_applications.service_diameter_km IS 'Đường kính vùng phục vụ, đơn vị km';
