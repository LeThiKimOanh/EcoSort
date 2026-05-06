CREATE TABLE waste_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,        -- plastic bottle, straw...
    category_id INT REFERENCES waste_categories(id),
    recyclable BOOLEAN,                -- override nếu cần
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);