ALTER TABLE waste_items ADD COLUMN ai_label VARCHAR;
ALTER TABLE waste_items RENAME COLUMN recyclable TO is_recyclable;
-- PLASTIC
UPDATE waste_items SET ai_label = 'plastic_bottle' WHERE name = 'plastic bottle';
UPDATE waste_items SET ai_label = 'plastic_bag' WHERE name = 'plastic bag';
UPDATE waste_items SET ai_label = 'plastic' WHERE name = 'plastic wrapper';
UPDATE waste_items SET ai_label = 'plastic' WHERE name = 'plastic cup';
UPDATE waste_items SET ai_label = 'plastic' WHERE name = 'straw';

-- METAL
UPDATE waste_items SET ai_label = 'metal_can' WHERE name = 'drink can';
UPDATE waste_items SET ai_label = 'metal' WHERE name = 'metal cap';
UPDATE waste_items SET ai_label = 'metal' WHERE name = 'aluminum foil';

-- PAPER
UPDATE waste_items SET ai_label = 'paper' WHERE name = 'paper';
UPDATE waste_items SET ai_label = 'cardboard' WHERE name = 'carton';
UPDATE waste_items SET ai_label = 'cardboard' WHERE name = 'cardboard';
UPDATE waste_items SET ai_label = 'paper' WHERE name = 'paper cup';

-- GLASS
UPDATE waste_items SET ai_label = 'glass' WHERE name = 'glass bottle';

-- ORGANIC
UPDATE waste_items SET ai_label = 'organic' WHERE name = 'food waste';

-- HAZARDOUS
UPDATE waste_items SET ai_label = 'battery' WHERE name = 'battery';
UPDATE waste_items SET ai_label = 'e_waste' WHERE name = 'electronic waste';

-- OTHER (TRASH)
UPDATE waste_items SET ai_label = 'trash' WHERE name = 'diaper';
UPDATE waste_items SET ai_label = 'trash' WHERE name = 'cigarette';
UPDATE waste_items SET ai_label = 'trash' WHERE name = 'mixed trash';
ALTER TABLE waste_items ADD COLUMN disposal_instruction TEXT;
UPDATE waste_items 
SET disposal_instruction = 'Rửa sạch và bỏ vào thùng tái chế nhựa'
WHERE ai_label = 'plastic_bottle';

UPDATE waste_items 
SET disposal_instruction = 'Bỏ vào thùng rác kim loại'
WHERE ai_label = 'metal_can';

UPDATE waste_items 
SET disposal_instruction = 'Không tái chế, bỏ vào rác thường'
WHERE ai_label = 'trash';