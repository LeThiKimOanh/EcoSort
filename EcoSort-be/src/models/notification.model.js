const pool = require("../config/db");

const createNotification = async ({ user_id, type, title, body, metadata }) => {
  const result = await pool.query(
    `INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [user_id, type, title, body, metadata ?? null]
  );
  return result.rows[0];
};

const listByUser = async (user_id, { limit = 30, offset = 0 }) => {
  const result = await pool.query(
    `SELECT id, type, title, body, read_at, metadata, created_at
     FROM notifications WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [user_id, limit, offset]
  );
  return result.rows;
};

const countUnread = async (user_id) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = $1 AND read_at IS NULL`,
    [user_id]
  );
  return result.rows[0].c;
};

const markRead = async (user_id, notification_id) => {
  const result = await pool.query(
    `UPDATE notifications SET read_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [notification_id, user_id]
  );
  return result.rows[0];
};

const markAllRead = async (user_id) => {
  await pool.query(
    `UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL`,
    [user_id]
  );
};

const deleteById = async (user_id, notification_id) => {
  const result = await pool.query(
    `DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id`,
    [notification_id, user_id]
  );
  return result.rows[0];
};

const deleteMany = async (user_id, ids) => {
  if (!ids.length) return 0;
  const result = await pool.query(
    `DELETE FROM notifications WHERE user_id = $1 AND id = ANY($2::int[])`,
    [user_id, ids]
  );
  return result.rowCount;
};

module.exports = {
  createNotification,
  listByUser,
  countUnread,
  markRead,
  markAllRead,
  deleteById,
  deleteMany,
};
