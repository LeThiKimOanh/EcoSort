ALTER TABLE waste_categories
ADD COLUMN IF NOT EXISTS name_vi VARCHAR(100);

ALTER TABLE waste_items
ADD COLUMN IF NOT EXISTS name_vi VARCHAR(255);

UPDATE waste_categories
SET name_vi = CASE name
    WHEN 'glass' THEN 'Thủy tinh'
    WHEN 'hazardous' THEN 'Chất thải nguy hại'
    WHEN 'metal' THEN 'Kim loại'
    WHEN 'organic' THEN 'Rác hữu cơ'
    WHEN 'other' THEN 'Rác khác'
    WHEN 'paper' THEN 'Giấy'
    WHEN 'plastic' THEN 'Nhựa'
    ELSE name
END;

UPDATE waste_items
SET name_vi = CASE name
    WHEN 'glass bottle' THEN 'Chai thủy tinh'
    WHEN 'battery' THEN 'Pin'
    WHEN 'electronic waste' THEN 'Rác thải điện tử'
    WHEN 'aluminum foil' THEN 'Giấy bạc nhôm'
    WHEN 'drink can' THEN 'Lon nước giải khát'
    WHEN 'metal cap' THEN 'Nắp kim loại'
    WHEN 'food waste' THEN 'Rác thực phẩm'
    WHEN 'cigarette' THEN 'Thuốc lá'
    WHEN 'diaper' THEN 'Tã / bỉm'
    WHEN 'mixed trash' THEN 'Rác hỗn hợp'
    WHEN 'cardboard' THEN 'Bìa carton'
    WHEN 'carton' THEN 'Hộp carton'
    WHEN 'paper' THEN 'Giấy'
    WHEN 'paper cup' THEN 'Cốc giấy'
    WHEN 'plastic bag' THEN 'Túi nhựa'
    WHEN 'plastic bottle' THEN 'Chai nhựa'
    WHEN 'plastic cup' THEN 'Cốc nhựa'
    WHEN 'plastic wrapper' THEN 'Bao bì nhựa'
    WHEN 'straw' THEN 'Ống hút'
    ELSE name
END;