-- 1. Chạy lệnh này trước để tạo 3 cột mới (nếu bạn chưa tạo)
ALTER TABLE waste_items 
ADD COLUMN IF NOT EXISTS co2_saved VARCHAR(255),
ADD COLUMN IF NOT EXISTS water_saved VARCHAR(255),
ADD COLUMN IF NOT EXISTS decompose_time VARCHAR(255);

-- 2. Chạy loạt lệnh UPDATE dưới đây để cập nhật dữ liệu cho từng item
-- NHÓM NHỰA (Plastic)
UPDATE waste_items 
SET co2_saved = 'Giảm 1.5kg CO2/kg', water_saved = 'Tiết kiệm 80%', decompose_time = '450 năm' 
WHERE id = 1; -- plastic bottle

UPDATE waste_items 
SET co2_saved = 'Giảm 1.2kg CO2/kg', water_saved = 'Tiết kiệm 70%', decompose_time = '10 - 1000 năm' 
WHERE id = 2; -- plastic bag

UPDATE waste_items 
SET co2_saved = 'Giảm 1kg CO2/kg', water_saved = 'Tiết kiệm 70%', decompose_time = '10 - 1000 năm' 
WHERE id = 3; -- plastic wrapper

UPDATE waste_items 
SET co2_saved = 'Giảm 1kg CO2/kg', water_saved = 'Tiết kiệm 70%', decompose_time = '200 năm' 
WHERE id = 4; -- straw

UPDATE waste_items 
SET co2_saved = 'Giảm 1.5kg CO2/kg', water_saved = 'Tiết kiệm 80%', decompose_time = '400 năm' 
WHERE id = 5; -- plastic cup


-- NHÓM KIM LOẠI (Metal)
UPDATE waste_items 
SET co2_saved = 'Giảm 95% phát thải', water_saved = 'Tiết kiệm 97%', decompose_time = '50 - 200 năm' 
WHERE id = 6; -- drink can (nhôm tiết kiệm cực nhiều năng lượng)

UPDATE waste_items 
SET co2_saved = 'Giảm 2kg CO2/kg', water_saved = 'Tiết kiệm 90%', decompose_time = '50 năm' 
WHERE id = 7; -- metal cap

UPDATE waste_items 
SET co2_saved = 'Giảm 95% phát thải', water_saved = 'Tiết kiệm 97%', decompose_time = '400 năm' 
WHERE id = 8; -- aluminum foil


-- NHÓM GIẤY (Paper & Cardboard)
UPDATE waste_items 
SET co2_saved = 'Giảm 1kg CO2/kg', water_saved = 'Tiết kiệm 26.000L/tấn', decompose_time = '2 - 6 tuần' 
WHERE id = 9; -- paper

UPDATE waste_items 
SET co2_saved = 'Giảm 1.5kg CO2/kg', water_saved = 'Tiết kiệm 26.000L/tấn', decompose_time = '2 tháng' 
WHERE id = 10; -- carton

UPDATE waste_items 
SET co2_saved = 'Giảm 1.5kg CO2/kg', water_saved = 'Tiết kiệm 26.000L/tấn', decompose_time = '2 tháng' 
WHERE id = 11; -- cardboard

UPDATE waste_items 
SET co2_saved = 'Giảm 1kg CO2/kg', water_saved = 'Tiết kiệm 50%', decompose_time = '20 năm' 
WHERE id = 12; -- paper cup (Lâu hơn do có màng nhựa bọc trong)


-- NHÓM THỦY TINH (Glass)
UPDATE waste_items 
SET co2_saved = 'Giảm 315kg CO2/tấn', water_saved = 'Tiết kiệm 50%', decompose_time = '1 triệu năm' 
WHERE id = 13; -- glass bottle


-- NHÓM HỮU CƠ (Organic)
UPDATE waste_items 
SET co2_saved = 'Ngăn khí Methane', water_saved = 'Bảo toàn độ ẩm đất', decompose_time = '2 - 6 tuần' 
WHERE id = 14; -- food waste


-- NHÓM RÁC THẢI ĐỘC HẠI & ĐIỆN TỬ (E-waste & Battery)
UPDATE waste_items 
SET co2_saved = 'Ngăn phát thải độc hại', water_saved = 'Bảo vệ mạch nước ngầm', decompose_time = '100 năm' 
WHERE id = 15; -- battery

UPDATE waste_items 
SET co2_saved = 'Giảm khai thác mỏ', water_saved = 'Ngăn ô nhiễm thủy ngân', decompose_time = 'Hàng ngàn năm' 
WHERE id = 16; -- electronic waste


-- NHÓM RÁC KHÁC (Không tái chế được / Khó tái chế)
UPDATE waste_items 
SET co2_saved = 'Không có', water_saved = 'Không có', decompose_time = '500 năm' 
WHERE id = 17; -- diaper

UPDATE waste_items 
SET co2_saved = 'Không có', water_saved = 'Ngăn hạt vi nhựa', decompose_time = '10 - 12 năm' 
WHERE id = 18; -- cigarette

UPDATE waste_items 
SET co2_saved = 'Không có', water_saved = 'Không có', decompose_time = 'Tùy thành phần' 
WHERE id = 19; -- mixed trash