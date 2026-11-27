UPDATE public.scrap_materials
SET name = CASE id
    WHEN 1 THEN 'Lon nước giải khát'
    WHEN 2 THEN 'Chai nhựa'
    WHEN 3 THEN 'Túi nhựa'
    WHEN 4 THEN 'Bao bì nhựa'
    WHEN 5 THEN 'Ống hút'
    WHEN 6 THEN 'Cốc nhựa'
    WHEN 7 THEN 'Nắp kim loại'
    WHEN 8 THEN 'Giấy bạc nhôm'
    WHEN 9 THEN 'Giấy'
    WHEN 10 THEN 'Hộp carton'
    WHEN 11 THEN 'Bìa carton'
    WHEN 12 THEN 'Cốc giấy'
    WHEN 13 THEN 'Chai thủy tinh'
    WHEN 14 THEN 'Rác thực phẩm'
    WHEN 15 THEN 'Pin'
    WHEN 16 THEN 'Rác thải điện tử'
    WHEN 17 THEN 'Tã / bỉm'
    WHEN 18 THEN 'Thuốc lá'
    WHEN 19 THEN 'Rác hỗn hợp'
    ELSE name
END
WHERE id BETWEEN 1 AND 19;