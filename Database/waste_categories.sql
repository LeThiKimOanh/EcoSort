CREATE TABLE waste_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,         -- plastic, metal, paper...
    recyclable BOOLEAN NOT NULL,       -- có tái chế không
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);