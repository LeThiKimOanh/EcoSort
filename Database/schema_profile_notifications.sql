
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth VARCHAR(128);
ALTER TABLE users ADD COLUMN IF NOT EXISTS district TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(32) NOT NULL DEFAULT 'user';
ALTER TABLE users ADD COLUMN IF NOT EXISTS collector_status VARCHAR(32) NOT NULL DEFAULT 'none';

COMMENT ON COLUMN users.date_of_birth IS 'Ngày sinh (chuỗi hiển thị như trên app)';
COMMENT ON COLUMN users.district IS 'Quận/Huyện - Phường/Xã';
COMMENT ON COLUMN users.address IS 'Địa chỉ chi tiết';
COMMENT ON COLUMN users.avatar_url IS 'Đường dẫn tương đối /uploads/avatars/... hoặc URL đầy đủ';
COMMENT ON COLUMN users.role IS 'user | collector';
COMMENT ON COLUMN users.collector_status IS 'none | pending | approved | rejected';

-- Yêu cầu đổi email/SĐT: lưu OTP gửi đến email mới hoặc (tạm) email hiện tại cho SĐT
CREATE TABLE IF NOT EXISTS profile_contact_changes (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  change_type VARCHAR(16) NOT NULL CHECK (change_type IN ('email', 'phone')),
  new_value VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  expired_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_profile_contact_user_type UNIQUE (user_id, change_type)
);

CREATE INDEX IF NOT EXISTS idx_profile_contact_user ON profile_contact_changes(user_id);

-- Thông báo trong app (chuông trên Home)
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  read_at TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user_id, created_at DESC);
