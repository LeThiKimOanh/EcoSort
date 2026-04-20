 INSERT INTO waste_categories (name, recyclable, description) VALUES
('plastic', TRUE, 'Nhựa có thể tái chế'),
('metal', TRUE, 'Kim loại tái chế'),
('paper', TRUE, 'Giấy và carton'),
('glass', TRUE, 'Thủy tinh'),
('organic', FALSE, 'Rác hữu cơ (compost)'),
('hazardous', FALSE, 'Rác nguy hại'),
('other', FALSE, 'Không tái chế');
-- Plastic
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('plastic bottle', 1, TRUE),
('plastic bag', 1, TRUE),
('plastic wrapper', 1, TRUE),
('straw', 1, TRUE),
('plastic cup', 1, TRUE);

-- Metal
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('drink can', 2, TRUE),
('metal cap', 2, TRUE),
('aluminum foil', 2, TRUE);

-- Paper
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('paper', 3, TRUE),
('carton', 3, TRUE),
('cardboard', 3, TRUE),
('paper cup', 3, TRUE);

-- Glass
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('glass bottle', 4, TRUE);

-- Organic
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('food waste', 5, FALSE);

-- Hazardous
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('battery', 6, FALSE),
('electronic waste', 6, FALSE);

-- Other
INSERT INTO waste_items (name, category_id, recyclable) VALUES
('diaper', 7, FALSE),
('cigarette', 7, FALSE),
('mixed trash', 7, FALSE);