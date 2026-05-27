-- Khóa tạm quyền gửi yêu cầu hủy tư cách (sau nhiều lần bị từ chối)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS revoke_request_locked_until TIMESTAMPTZ;
