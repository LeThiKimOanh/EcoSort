-- Giá tham khảo trước đây lưu theo nghìn đồng (2,5 = 2.500đ).
-- Chuyển các mức còn nhỏ hơn 1.000 sang số tiền VND/kg.
UPDATE scrap_materials
SET
  min_price = CASE
    WHEN min_price IS NOT NULL AND min_price > 0 AND min_price < 1000 THEN min_price * 1000
    ELSE min_price
  END,
  max_price = CASE
    WHEN max_price IS NOT NULL AND max_price > 0 AND max_price < 1000 THEN max_price * 1000
    ELSE max_price
  END,
  updated_at = NOW()
WHERE
  (min_price IS NOT NULL AND min_price > 0 AND min_price < 1000)
  OR (max_price IS NOT NULL AND max_price > 0 AND max_price < 1000);
