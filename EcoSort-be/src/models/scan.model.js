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

const listHistoryByUserId = async (userId, { limit = 50, offset = 0 } = {}) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const sqlWithCreatedAt = `
    SELECT
      sh.id,
      sh.image_url,
      sh.confidence,
      sh.created_at,
      wi.name AS item_name,
      wi.is_recyclable,
      wi.disposal_instruction,
      wi.co2_saved,
      wi.water_saved,
      wi.decompose_time,
      wi.id AS waste_item_id,
      sm.id AS scrap_material_id,
      sm.min_price,
      sm.max_price,
      sm.unit AS price_unit,
      wc.id AS category_id,
      wc.name AS category_name,
      COALESCE(NULLIF(wc.name_vi, ''), wc.name) AS category_display_name,
      wa.action_type,
      wa.status AS action_status
    FROM scan_history sh
    JOIN waste_items wi ON wi.id = sh.item_id
    JOIN waste_categories wc ON wc.id = wi.category_id
    LEFT JOIN scrap_materials sm ON sm.waste_item_id = wi.id AND sm.is_active = TRUE
    LEFT JOIN LATERAL (
      SELECT action_type, status
      FROM waste_actions
      WHERE scan_id = sh.id
      ORDER BY id DESC
      LIMIT 1
    ) wa ON true
    WHERE sh.user_id = $1
    ORDER BY sh.created_at DESC NULLS LAST, sh.id DESC
    LIMIT $2 OFFSET $3
  `;

  const sqlFallback = `
    SELECT
      sh.id,
      sh.image_url,
      sh.confidence,
      NULL::timestamptz AS created_at,
      wi.name AS item_name,
      wi.is_recyclable,
      wi.disposal_instruction,
      wi.co2_saved,
      wi.water_saved,
      wi.decompose_time,
      wi.id AS waste_item_id,
      sm.id AS scrap_material_id,
      sm.min_price,
      sm.max_price,
      sm.unit AS price_unit,
      wc.id AS category_id,
      wc.name AS category_name,
      COALESCE(NULLIF(wc.name_vi, ''), wc.name) AS category_display_name,
      wa.action_type,
      wa.status AS action_status
    FROM scan_history sh
    JOIN waste_items wi ON wi.id = sh.item_id
    JOIN waste_categories wc ON wc.id = wi.category_id
    LEFT JOIN scrap_materials sm ON sm.waste_item_id = wi.id AND sm.is_active = TRUE
    LEFT JOIN LATERAL (
      SELECT action_type, status
      FROM waste_actions
      WHERE scan_id = sh.id
      ORDER BY id DESC
      LIMIT 1
    ) wa ON true
    WHERE sh.user_id = $1
    ORDER BY sh.id DESC
    LIMIT $2 OFFSET $3
  `;

  let result;
  try {
    result = await pool.query(sqlWithCreatedAt, [
      userId,
      safeLimit,
      safeOffset,
    ]);
  } catch (err) {
    if (err?.code !== "42703") throw err;
    result = await pool.query(sqlFallback, [userId, safeLimit, safeOffset]);
  }

  return result.rows;
};

const countHistoryByUserId = async (userId) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS total FROM scan_history WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0]?.total ?? 0;
};

const deleteByIdForUser = async (scanId, userId) => {
  const result = await pool.query(
    `DELETE FROM scan_history WHERE id = $1 AND user_id = $2::uuid RETURNING id`,
    [scanId, userId],
  );
  return result.rows[0] || null;
};

module.exports = {
  findItemByLabel,
  findCategoryById,
  createScanHistory,
  listHistoryByUserId,
  countHistoryByUserId,
  deleteByIdForUser,
};
