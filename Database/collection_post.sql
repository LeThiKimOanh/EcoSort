CREATE TABLE collection_posts (
    -- ID bài đăng
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Người đăng bài
    user_id UUID NOT NULL,

    -- Liên kết với lịch sử scan
    scan_id INTEGER,

    -- Thông tin bài đăng
    title VARCHAR(255) NOT NULL,
    description TEXT,

    -- Loại rác
    waste_type VARCHAR(50) NOT NULL,

    -- Khối lượng / số lượng
    quantity_value DECIMAL(10,2),
    quantity_unit VARCHAR(20),
    -- ví dụ: 2.5 + kg

    -- Ảnh thực tế
    image_url TEXT,

    -- Địa điểm lấy hàng
    address TEXT NOT NULL,
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),

    -- Thời gian thu gom
    pickup_date DATE,
    pickup_time_from TIME,
    pickup_time_to TIME,

    -- Thông tin liên hệ
    contact_phone VARCHAR(30),

    -- Trạng thái bài đăng
    status VARCHAR(30) DEFAULT 'WAITING_COLLECTOR',
    /*
      WAITING_COLLECTOR = chờ người thu gom nhận đơn
      COLLECTING        = đang thu gom
      COMPLETED         = đã hoàn tất
      CANCELLED         = đã huỷ
    */

    -- Người nhận thu gom
    collector_id UUID,

    -- Điểm môi trường hiển thị
    eco_points INTEGER DEFAULT 0,

    -- Thời gian
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- ===== FOREIGN KEY =====

    CONSTRAINT fk_collection_post_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_collection_post_scan
        FOREIGN KEY (scan_id)
        REFERENCES scan_history(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_collection_post_collector
        FOREIGN KEY (collector_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);

-- =========================
-- INDEX
-- =========================

CREATE INDEX idx_collection_posts_status
ON collection_posts(status);

CREATE INDEX idx_collection_posts_user
ON collection_posts(user_id);

CREATE INDEX idx_collection_posts_waste_type
ON collection_posts(waste_type);

CREATE INDEX idx_collection_posts_created_at
ON collection_posts(created_at DESC);

ALTER TABLE collection_posts
ADD COLUMN caption TEXT;

ALTER TABLE collection_posts
ADD COLUMN images TEXT[];

ALTER TABLE collection_posts
ADD COLUMN current_location_name TEXT;

ALTER TABLE collection_posts
ADD COLUMN start_date DATE;

ALTER TABLE collection_posts
ADD COLUMN end_date DATE;

ALTER TABLE collection_posts
ADD COLUMN likes_count INTEGER DEFAULT 0;

ALTER TABLE collection_posts
ADD COLUMN comments_count INTEGER DEFAULT 0;

ALTER TABLE collection_posts
ADD COLUMN shares_count INTEGER DEFAULT 0;