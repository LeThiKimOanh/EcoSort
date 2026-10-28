-- Điểm thu gom cố định (điểm thu mua phế liệu, trạm tái chế, thùng rác phân loại...)
-- do admin quản lý, người dân xem trên bản đồ "Khám phá".
-- Chạy trong pgAdmin 4 (Query Tool) trên database EcoSort. Chạy lại nhiều lần vẫn an toàn.
CREATE TABLE IF NOT EXISTS public.collection_points (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(255) NOT NULL,
    -- SCRAP_BUYER: điểm thu mua phế liệu | RECYCLING: trạm tái chế
    -- BIN: thùng rác phân loại | OTHER: khác
    point_type varchar(30) NOT NULL DEFAULT 'SCRAP_BUYER',
    address text NOT NULL,
    latitude numeric(10,7) NOT NULL,
    longitude numeric(10,7) NOT NULL,
    phone varchar(30),
    opening_hours varchar(120),
    -- Các loại rác nhận: plastic, paper, metal, glass, organic, electronic, general
    waste_types text[] NOT NULL DEFAULT '{}',
    description text,
    image_url text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT collection_points_type_check
        CHECK (point_type IN ('SCRAP_BUYER', 'RECYCLING', 'BIN', 'OTHER')),
    CONSTRAINT collection_points_lat_check CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT collection_points_lng_check CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX IF NOT EXISTS idx_collection_points_active
    ON public.collection_points (is_active);
CREATE INDEX IF NOT EXISTS idx_collection_points_coords
    ON public.collection_points (latitude, longitude);
