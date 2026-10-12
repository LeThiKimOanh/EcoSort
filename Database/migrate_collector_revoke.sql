-- ============================================================
-- Bảng yêu cầu hủy tư cách thu gom (do collector tự gửi)
-- ============================================================
CREATE TABLE IF NOT EXISTS collector_revoke_requests (
  id             SERIAL PRIMARY KEY,
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Lý do collector muốn hủy tư cách
  reason         TEXT NOT NULL,
  -- Thông tin bổ sung: liên hệ, xác nhận không có đơn đang dở, ...
  contact_note   TEXT,           -- SĐT / email liên hệ bổ sung
  pending_orders_confirm BOOLEAN DEFAULT FALSE, -- Xác nhận không còn đơn đang dở
  additional_info TEXT,          -- Thông tin tự khai thêm

  status         VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','approved','rejected')),

  admin_note     TEXT,           -- Lý do từ chối / ghi chú của admin
  reviewed_by    TEXT,           -- Email/tên admin xét duyệt
  reviewed_at    TIMESTAMPTZ,

  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collector_revoke_requests_user_id
  ON collector_revoke_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_collector_revoke_requests_status
  ON collector_revoke_requests(status);
