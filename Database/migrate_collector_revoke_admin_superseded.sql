-- Trạng thái đơn yêu cầu hủy bị admin tước tư cách trực tiếp (không qua duyệt đơn)
ALTER TABLE collector_revoke_requests
  DROP CONSTRAINT IF EXISTS collector_revoke_requests_status_check;

ALTER TABLE collector_revoke_requests
  ADD CONSTRAINT collector_revoke_requests_status_check
  CHECK (status IN ('pending', 'approved', 'rejected', 'revoked_by_admin'));
