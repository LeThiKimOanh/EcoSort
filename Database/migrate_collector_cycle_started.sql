-- Mốc bắt đầu chu kỳ thu gom hiện tại (reset lịch sử yêu cầu hủy tư cách cũ)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS collector_cycle_started_at TIMESTAMPTZ;
