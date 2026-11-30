
-- ==========================================
-- 1. CREATE TABLE: chat_conversations
-- ==========================================

CREATE TABLE IF NOT EXISTS chat_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    offer_id UUID NOT NULL UNIQUE,

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'closed')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    closed_at TIMESTAMPTZ NULL,

    CONSTRAINT fk_chat_conversation_offer
        FOREIGN KEY (offer_id)
        REFERENCES collection_post_offers(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_chat_conversation_closed_at
        CHECK (
            (status = 'active' AND closed_at IS NULL)
            OR
            (status = 'closed' AND closed_at IS NOT NULL)
        )
);


-- ==========================================
-- 2. CREATE TABLE: chat_messages
-- ==========================================

CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id UUID NOT NULL,

    sender_id UUID NOT NULL,

    message TEXT NULL,

    message_type VARCHAR(20) NOT NULL DEFAULT 'text',

    image_url TEXT NULL,

    cloudinary_public_id TEXT NULL,

    location_latitude DOUBLE PRECISION NULL,

    location_longitude DOUBLE PRECISION NULL,

    read_at TIMESTAMPTZ NULL,

    recalled_at TIMESTAMPTZ NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_chat_message_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES chat_conversations(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_chat_message_sender
        FOREIGN KEY (sender_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_chat_message_content
        CHECK (
            recalled_at IS NOT NULL
            OR NULLIF(BTRIM(message), '') IS NOT NULL
            OR image_url IS NOT NULL
            OR (location_latitude IS NOT NULL AND location_longitude IS NOT NULL)
        ),

    CONSTRAINT chk_chat_message_type
        CHECK (message_type IN ('text', 'image', 'location')),

    CONSTRAINT chk_chat_message_location
        CHECK (
            message_type <> 'location'
            OR (
                location_latitude IS NOT NULL
                AND location_longitude IS NOT NULL
                AND location_latitude BETWEEN -90 AND 90
                AND location_longitude BETWEEN -180 AND 180
            )
        )
);


-- ==========================================
-- 3. CREATE INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation
ON chat_messages(conversation_id, created_at);

CREATE INDEX IF NOT EXISTS idx_chat_messages_sender
ON chat_messages(sender_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_unread
ON chat_messages(conversation_id, sender_id, read_at)
WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_chat_conversations_status
ON chat_conversations(status);


-- ==========================================
-- 4. VERIFY TABLES
-- ==========================================

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
      'chat_conversations',
      'chat_messages'
  )
ORDER BY table_name;
