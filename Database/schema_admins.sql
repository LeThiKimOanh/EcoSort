-- Quản trị viên EcoSort — tách biệt bảng users (app người dân / collector).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(32),
  password VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

COMMENT ON TABLE admins IS 'Tài khoản đăng ký qua web admin portal; không trùng với users của app.';
COMMENT ON COLUMN admins.is_verified IS 'TRUE sau khi xác thực OTP email';

CREATE TABLE IF NOT EXISTS admin_verifications (
  id SERIAL PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  otp_code VARCHAR(6) NOT NULL,
  expired_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_verifications_admin ON admin_verifications(admin_id);
