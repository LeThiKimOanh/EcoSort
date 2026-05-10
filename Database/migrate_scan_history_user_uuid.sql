-- Khớp user_id với users.id (UUID) — sửa lỗi: invalid input syntax for type integer
-- PostgreSQL không ép được integer UUID; thay cột (dữ liệu user_id cũ không còn mapping).

BEGIN;

ALTER TABLE waste_actions DROP COLUMN IF EXISTS user_id CASCADE;
ALTER TABLE waste_actions
  ADD COLUMN user_id UUID REFERENCES public.users (id) ON DELETE SET NULL;

ALTER TABLE scan_history DROP COLUMN IF EXISTS user_id CASCADE;
ALTER TABLE scan_history
  ADD COLUMN user_id UUID REFERENCES public.users (id) ON DELETE SET NULL;

COMMIT;
