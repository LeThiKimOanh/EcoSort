// src/models/scan.model.js

const pool = require("../config/db");

const findItemByLabel = async (label) => {
  const result = await pool.query(
    "SELECT * FROM waste_items WHERE label = $1 LIMIT 1",
    [label],
  );
  return result.rows[0];
};

const findCategoryById = async (id) => {
  const result = await pool.query(
    "SELECT * FROM waste_categories WHERE id = $1",
    [id],
  );
  return result.rows[0];
};

const createScanHistory = async (
  userId,
  imageUrl,
  prediction,
  confidence,
  itemId,
) => {
  const result = await pool.query(
    `INSERT INTO scan_history (user_id, image_url, prediction, confidence, item_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, imageUrl, prediction, confidence, itemId],
  );

  return result.rows[0];
};

module.exports = {
  findItemByLabel,
  findCategoryById,
  createScanHistory,
};
