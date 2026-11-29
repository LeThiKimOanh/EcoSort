ALTER TABLE chat_messages
  ADD COLUMN IF NOT EXISTS location_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS recalled_at TIMESTAMPTZ;

ALTER TABLE chat_messages
  DROP CONSTRAINT IF EXISTS chat_messages_message_type_check,
  DROP CONSTRAINT IF EXISTS chk_chat_message_type,
  ADD CONSTRAINT chk_chat_message_type
    CHECK (message_type IN ('text', 'image', 'location')),
  DROP CONSTRAINT IF EXISTS chk_chat_message_content,
  ADD CONSTRAINT chk_chat_message_content
    CHECK (
      recalled_at IS NOT NULL
      OR NULLIF(BTRIM(message), '') IS NOT NULL
      OR image_url IS NOT NULL
      OR (location_latitude IS NOT NULL AND location_longitude IS NOT NULL)
    ),
  DROP CONSTRAINT IF EXISTS chk_chat_message_location,
  ADD CONSTRAINT chk_chat_message_location
    CHECK (
      message_type <> 'location'
      OR (
        location_latitude IS NOT NULL
        AND location_longitude IS NOT NULL
        AND location_latitude BETWEEN -90 AND 90
        AND location_longitude BETWEEN -180 AND 180
      )
    );

CREATE INDEX IF NOT EXISTS idx_chat_messages_unread
  ON chat_messages(conversation_id, sender_id, read_at)
  WHERE read_at IS NULL;
