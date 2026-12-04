const pool = require("../config/db");

/** Hồ sơ/ảnh/email/SĐT chỉ toast trên app — không lưu vào hộp thông báo. */
const SELF_PROFILE_NOISE_TYPES = [
  "profile_updated",
  "avatar_updated",
  "email_changed",
  "phone_changed",
];

const purgeSelfProfileNoise = async (user_id) => {
  await pool.query(
    `DELETE FROM notifications
     WHERE user_id = $1 AND type = ANY($2::text[])`,
    [user_id, SELF_PROFILE_NOISE_TYPES]
  );
};

const upsertChatDigest = async (notice) => {
  const conversationId = notice?.metadata?.conversationId;
  if (!notice?.user_id || !conversationId) return null;
  const existing = await pool.query(
    `SELECT id
     FROM notifications
     WHERE user_id = $1
       AND type = 'chat_message'
       AND read_at IS NULL
       AND metadata->>'conversationId' = $2
     ORDER BY id DESC
     LIMIT 1`,
    [notice.user_id, String(conversationId)],
  );
  const current = existing.rows[0];
  if (current) {
    const updated = await pool.query(
      `UPDATE notifications
       SET title = $2, body = $3, metadata = $4, created_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [current.id, notice.title, notice.body, notice.metadata],
    );
    await pool.query(
      `DELETE FROM notifications
       WHERE user_id = $1
         AND type = 'chat_message'
         AND read_at IS NULL
         AND metadata->>'conversationId' = $2
         AND id <> $3`,
      [notice.user_id, String(conversationId), current.id],
    );
    return updated.rows[0];
  }
  return createNotification(notice);
};

const clearChatDigest = async (user_id, conversationId) => {
  if (!user_id || !conversationId) return;
  await pool.query(
    `UPDATE notifications
     SET read_at = NOW()
     WHERE user_id = $1
       AND type = 'chat_message'
       AND read_at IS NULL
       AND metadata->>'conversationId' = $2`,
    [user_id, String(conversationId)],
  );
};

const createNotification = async ({ user_id, type, title, body, metadata }) => {
  if (SELF_PROFILE_NOISE_TYPES.includes(type)) {
    return null;
  }
  const result = await pool.query(
    `INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [user_id, type, title, body, metadata ?? null]
  );
  return result.rows[0];
};

const listByUser = async (user_id, { limit = 30, offset = 0 }) => {
  await purgeSelfProfileNoise(user_id);
  await pool.query(
    `DELETE FROM notifications older
     USING notifications newer
     WHERE older.user_id = $1
       AND older.type = 'chat_message'
       AND newer.user_id = older.user_id
       AND newer.type = 'chat_message'
       AND newer.metadata->>'conversationId' IS NOT NULL
       AND newer.metadata->>'conversationId' = older.metadata->>'conversationId'
       AND newer.id > older.id`,
    [user_id],
  );
  const result = await pool.query(
    `SELECT id, type, title, body, read_at, metadata, created_at
     FROM notifications
     WHERE user_id = $1
       AND NOT (type = ANY($4::text[]))
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [user_id, limit, offset, SELF_PROFILE_NOISE_TYPES]
  );
  return result.rows;
};

const countUnread = async (user_id) => {
  await purgeSelfProfileNoise(user_id);
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM notifications
     WHERE user_id = $1
       AND read_at IS NULL
       AND NOT (type = ANY($2::text[]))`,
    [user_id, SELF_PROFILE_NOISE_TYPES]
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
  upsertChatDigest,
  clearChatDigest,
  listByUser,
  countUnread,
  markRead,
  markAllRead,
  deleteById,
  deleteMany,
};
