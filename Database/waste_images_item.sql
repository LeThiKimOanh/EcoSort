CREATE TABLE IF NOT EXISTS waste_images (
    id SERIAL PRIMARY KEY,
    waste_item_id INTEGER REFERENCES waste_items(id),
    image_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);