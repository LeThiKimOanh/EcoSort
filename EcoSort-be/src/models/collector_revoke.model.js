const pool = require("../config/db");

const create = async ({
  user_id,
  reason,
  contact_note,
  pending_orders_confirm,
  additional_info,
}) => {
  const result = await pool.query(
    `INSERT INTO collector_revoke_requests
       (user_id, reason, contact_note, pending_orders_confirm, additional_info)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      user_id,
      reason,
      contact_note || null,
      pending_orders_confirm === true,
      additional_info || null,
    ],
  );
  return result.rows[0];
};

const findPendingByUserId = async (user_id) => {
  const result = await pool.query(
    `SELECT * FROM collector_revoke_requests
     WHERE user_id = $1 AND status = 'pending'
     ORDER BY id DESC LIMIT 1`,
    [user_id],
  );
  return result.rows[0] || null;
};

const findLatestByUserId = async (user_id) => {
  const result = await pool.query(
    `SELECT * FROM collector_revoke_requests
     WHERE user_id = $1
     ORDER BY id DESC LIMIT 1`,
    [user_id],
  );
  return result.rows[0] || null;
};

const findPendingByUserIdSince = async (user_id, since) => {
  if (!since) return null;
  const result = await pool.query(
    `SELECT * FROM collector_revoke_requests
     WHERE user_id = $1
       AND status = 'pending'
       AND created_at >= $2::timestamptz
     ORDER BY id DESC LIMIT 1`,
    [user_id, since],
  );
  return result.rows[0] || null;
};

const findLatestByUserIdSince = async (user_id, since) => {
  if (!since) return null;
  const result = await pool.query(
    `SELECT * FROM collector_revoke_requests
     WHERE user_id = $1
       AND created_at >= $2::timestamptz
     ORDER BY id DESC LIMIT 1`,
    [user_id, since],
  );
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await pool.query(
    `SELECT r.*, u.full_name, u.email, u.phone, u.district, u.address,
            u.collector_status, u.role,
            a.vehicle_type, a.service_area, a.accepted_category_ids, a.notes AS app_notes,
            a.created_at AS app_created_at
     FROM collector_revoke_requests r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN LATERAL (
       SELECT * FROM collector_applications
       WHERE user_id = r.user_id AND status = 'approved'
       ORDER BY id DESC LIMIT 1
     ) a ON true
     WHERE r.id = $1`,
    [id],
  );
  return result.rows[0] || null;
};

const listPending = async ({ limit = 30, offset = 0 }) => {
  const result = await pool.query(
    `SELECT r.*, u.full_name, u.email, u.phone, u.district
     FROM collector_revoke_requests r
     JOIN users u ON u.id = r.user_id
     WHERE r.status = 'pending'
     ORDER BY r.created_at ASC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
};

const countPending = async () => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c FROM collector_revoke_requests WHERE status = 'pending'`,
  );
  return result.rows[0].c;
};

const setDecision = async (id, { status, admin_note, reviewed_by }) => {
  const result = await pool.query(
    `UPDATE collector_revoke_requests
       SET status = $2, admin_note = $3, reviewed_by = $4,
           reviewed_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [id, status, admin_note || null, reviewed_by || null],
  );
  return result.rows[0] || null;
};

/** Đóng mọi đơn pending khi admin tước tư cách trực tiếp */
const closePendingAsAdminRevoked = async (
  user_id,
  { reviewed_by, admin_note },
  client = null,
) => {
  const db = client || pool;
  const note =
    admin_note ||
    "Admin đã tước tư cách thu gom trực tiếp. Đơn yêu cầu hủy tư cách không còn hiệu lực.";
  const result = await db.query(
    `UPDATE collector_revoke_requests
       SET status = 'revoked_by_admin',
           admin_note = $3,
           reviewed_by = $2,
           reviewed_at = NOW(),
           updated_at = NOW()
     WHERE user_id = $1 AND status = 'pending'
     RETURNING *`,
    [user_id, reviewed_by || null, note],
  );
  return result.rows;
};

/** Đồng bộ đơn pending còn sót khi user không còn là collector active */
const syncStalePendingRequests = async () => {
  const result = await pool.query(
    `UPDATE collector_revoke_requests r
       SET status = 'revoked_by_admin',
           admin_note = COALESCE(
             r.admin_note,
             'Tài khoản đã bị tước tư cách thu gom. Đơn yêu cầu hủy tư cách không còn hiệu lực.'
           ),
           reviewed_at = COALESCE(r.reviewed_at, NOW()),
           updated_at = NOW()
     FROM users u
     WHERE u.id = r.user_id
       AND r.status = 'pending'
       AND (u.collector_status IS DISTINCT FROM 'approved' OR u.role IS DISTINCT FROM 'collector')
     RETURNING r.id`,
  );
  return result.rowCount || 0;
};

const listForAdmin = async ({ limit = 30, offset = 0 }) => {
  const result = await pool.query(
    `SELECT r.*, u.full_name, u.email, u.phone, u.district,
            u.collector_status, u.role
     FROM collector_revoke_requests r
     JOIN users u ON u.id = r.user_id
     WHERE r.status IN ('pending', 'revoked_by_admin')
     ORDER BY
       CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
       r.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
};

const countForAdmin = async () => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM collector_revoke_requests
     WHERE status IN ('pending', 'revoked_by_admin')`,
  );
  return result.rows[0].c;
};

const countActionablePending = async () => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM collector_revoke_requests r
     JOIN users u ON u.id = r.user_id
     WHERE r.status = 'pending'
       AND u.collector_status = 'approved'
       AND u.role = 'collector'`,
  );
  return result.rows[0].c;
};

const deleteByUserId = async (user_id, client = null) => {
  const db = client || pool;
  const result = await db.query(
    `DELETE FROM collector_revoke_requests WHERE user_id = $1`,
    [user_id],
  );
  return result.rowCount || 0;
};

const deleteBefore = async (user_id, before, client = null) => {
  if (!before) return 0;
  const db = client || pool;
  const result = await db.query(
    `DELETE FROM collector_revoke_requests
     WHERE user_id = $1 AND created_at < $2::timestamptz`,
    [user_id, before],
  );
  return result.rowCount || 0;
};

/** Lấy danh sách collector đang active với thông tin đăng ký */
const listActiveCollectors = async ({ limit = 50, offset = 0, search = "" }) => {
  const params = [`%${search}%`, limit, offset];
  const sqlAttempt1 = `
    SELECT u.id, u.full_name, u.email, u.phone, u.district, u.address,
           u.role, u.collector_status, u.avatar_url, u.created_at,
           CASE
             WHEN cs.status IN ('TRIAL', 'ACTIVE') AND cs.ends_at <= NOW()
               THEN 'EXPIRED'
             ELSE cs.status
           END AS subscription_status,
           cs.starts_at AS subscription_starts_at,
           cs.ends_at AS subscription_ends_at,
           a.id AS app_id, a.vehicle_type, a.service_area,
           a.service_lat, a.service_lng, a.service_diameter_km,
           a.accepted_category_ids, a.notes AS app_notes,
           a.created_at AS app_created_at,
           (SELECT COUNT(*)::int FROM collection_posts cp
            WHERE cp.collector_id = u.id) AS total_collected,
           (SELECT COUNT(*)::int FROM collection_posts cp
            WHERE cp.collector_id = u.id
              AND UPPER(COALESCE(cp.collection_status, cp.status::text)) = 'COMPLETED'
           ) AS total_completed,
           (SELECT ROUND(AVG(stars)::numeric, 1)
            FROM collection_ratings r
            WHERE r.collector_id = u.id) AS rating_average,
           (SELECT COUNT(*)::int
            FROM collection_ratings r
            WHERE r.collector_id = u.id) AS rating_count
    FROM users u
    LEFT JOIN LATERAL (
      SELECT * FROM collector_applications ca
      WHERE ca.user_id = u.id AND ca.status = 'approved'
      ORDER BY ca.id DESC LIMIT 1
    ) a ON true
    LEFT JOIN collector_subscriptions cs ON cs.user_id = u.id
    WHERE u.collector_status = 'approved'
      AND u.role = 'collector'
      AND (u.full_name ILIKE $1 OR u.email ILIKE $1 OR u.phone ILIKE $1)
    ORDER BY u.created_at DESC
    LIMIT $2 OFFSET $3
  `;

  const sqlFallback = `
    SELECT u.id, u.full_name, u.email, u.phone, u.district, u.address,
           u.role, u.collector_status, u.avatar_url, u.created_at,
           CASE
             WHEN cs.status IN ('TRIAL', 'ACTIVE') AND cs.ends_at <= NOW()
               THEN 'EXPIRED'
             ELSE cs.status
           END AS subscription_status,
           cs.starts_at AS subscription_starts_at,
           cs.ends_at AS subscription_ends_at,
           a.id AS app_id, a.vehicle_type, a.service_area,
           a.service_lat, a.service_lng, a.service_diameter_km,
           a.accepted_category_ids, a.notes AS app_notes,
           a.created_at AS app_created_at,
           (SELECT COUNT(*)::int FROM collection_posts cp
            WHERE cp.collector_id = u.id) AS total_collected,
           (SELECT COUNT(*)::int FROM collection_posts cp
            WHERE cp.collector_id = u.id
              AND UPPER(cp.status::text) = 'COMPLETED'
           ) AS total_completed,
           (SELECT ROUND(AVG(stars)::numeric, 1)
            FROM collection_ratings r
            WHERE r.collector_id = u.id) AS rating_average,
           (SELECT COUNT(*)::int
            FROM collection_ratings r
            WHERE r.collector_id = u.id) AS rating_count
    FROM users u
    LEFT JOIN LATERAL (
      SELECT * FROM collector_applications ca
      WHERE ca.user_id = u.id AND ca.status = 'approved'
      ORDER BY ca.id DESC LIMIT 1
    ) a ON true
    LEFT JOIN collector_subscriptions cs ON cs.user_id = u.id
    WHERE u.collector_status = 'approved'
      AND u.role = 'collector'
      AND (u.full_name ILIKE $1 OR u.email ILIKE $1 OR u.phone ILIKE $1)
    ORDER BY u.created_at DESC
    LIMIT $2 OFFSET $3
  `;

  try {
    const result = await pool.query(sqlAttempt1, params);
    return result.rows;
  } catch (err) {
    if (err?.code === "42P01") {
      const bare = sqlAttempt1.replace(
        /,\s*\(SELECT ROUND\(AVG\(stars\)[\s\S]*?AS rating_count\s*/,
        "\n",
      );
      const result = await pool.query(bare, params);
      return result.rows;
    }
    // 42703 = undefined_column -> DB không có collection_status
    if (err?.code !== "42703") throw err;
    try {
      const result = await pool.query(sqlFallback, params);
      return result.rows;
    } catch (fallbackErr) {
      if (fallbackErr?.code !== "42P01") throw fallbackErr;
      const bare = sqlFallback.replace(
        /,\s*\(SELECT ROUND\(AVG\(stars\)[\s\S]*?AS rating_count\s*/,
        "\n",
      );
      const result = await pool.query(bare, params);
      return result.rows;
    }
  }
};

const countRejectedByUserId = async (user_id) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM collector_revoke_requests
     WHERE user_id = $1 AND status = 'rejected'`,
    [user_id],
  );
  return result.rows[0].c;
};

const countRejectedByUserIdSince = async (user_id, since) => {
  if (!since) return 0;
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM collector_revoke_requests
     WHERE user_id = $1
       AND status = 'rejected'
       AND created_at >= $2::timestamptz`,
    [user_id, since],
  );
  return result.rows[0].c;
};

const countActiveCollectors = async (search = "") => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM users
     WHERE collector_status = 'approved' AND role = 'collector'
       AND (full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1)`,
    [`%${search}%`],
  );
  return result.rows[0].c;
};

module.exports = {
  create,
  findPendingByUserId,
  findLatestByUserId,
  findPendingByUserIdSince,
  findLatestByUserIdSince,
  findById,
  listPending,
  listForAdmin,
  countPending,
  countForAdmin,
  countActionablePending,
  setDecision,
  closePendingAsAdminRevoked,
  syncStalePendingRequests,
  deleteByUserId,
  deleteBefore,
  countRejectedByUserId,
  countRejectedByUserIdSince,
  listActiveCollectors,
  countActiveCollectors,
};
