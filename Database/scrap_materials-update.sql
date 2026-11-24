-- EcoSort: đặt tên tiếng Việt cho scrap_materials.
-- Bản gốc của Oanh cập nhật theo id (chỉ đúng trên DB của Oanh).
-- Bản này cập nhật theo waste_items.name để dùng được trên mọi máy.

UPDATE public.scrap_materials sm
SET
  name = CASE LOWER(wi.name)
    WHEN 'drink can' THEN 'Lon nước giải khát'
    WHEN 'plastic bottle' THEN 'Chai nhựa'
    WHEN 'plastic bag' THEN 'Túi nhựa'
    WHEN 'plastic wrapper' THEN 'Bao bì nhựa'
    WHEN 'straw' THEN 'Ống hút'
    WHEN 'plastic cup' THEN 'Cốc nhựa'
    WHEN 'metal cap' THEN 'Nắp kim loại'
    WHEN 'aluminum foil' THEN 'Giấy bạc nhôm'
    WHEN 'paper' THEN 'Giấy'
    WHEN 'carton' THEN 'Hộp carton'
    WHEN 'cardboard' THEN 'Bìa carton'
    WHEN 'paper cup' THEN 'Cốc giấy'
    WHEN 'glass bottle' THEN 'Chai thủy tinh'
    WHEN 'food waste' THEN 'Rác thực phẩm'
    WHEN 'battery' THEN 'Pin'
    WHEN 'electronic waste' THEN 'Rác thải điện tử'
    WHEN 'diaper' THEN 'Tã / bỉm'
    WHEN 'cigarette' THEN 'Thuốc lá'
    WHEN 'mixed trash' THEN 'Rác hỗn hợp'
    ELSE sm.name
  END,
  updated_at = NOW()
FROM public.waste_items wi
WHERE sm.waste_item_id = wi.id;
