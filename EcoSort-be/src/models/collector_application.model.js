const pool = require("../config/db");

const create = async (
  clientOrPool,
  {
    user_id,
    vehicle_type,
    service_area,
    service_lat,
    service_lng,
    service_diameter_km,
    accepted_category_ids,
    notes,
  },
) => {
  const db = clientOrPool || pool;
  const result = await db.query(
    `INSERT INTO collector_applications
       (user_id, vehicle_type, service_area, service_lat, service_lng,
        service_diameter_km, accepted_category_ids, notes, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, 'pending')
     RETURNING *`,
    [
      user_id,
      vehicle_type || null,
      service_area || null,
      service_lat,
      service_lng,
      service_diameter_km,
      JSON.stringify(accepted_category_ids || []),
      notes || null,
    ],
  );
  return result.rows[0];
};

const findPendingByUserId = async (user_id) => {
  const result = await pool.query(
    `SELECT * FROM collector_applications
     WHERE user_id = $1 AND status = 'pending'
     ORDER BY id DESC LIMIT 1`,
    [user_id],
  );
  return result.rows[0];
};

const findById = async (id) => {
  const result = await pool.query(
    `SELECT a.*, u.full_name, u.email, u.phone, u.district, u.address
     FROM collector_applications a
     JOIN users u ON u.id = a.user_id
     WHERE a.id = $1`,
    [id],
  );
  return result.rows[0];
};

const listPending = async ({ limit = 30, offset = 0 }) => {
  const result = await pool.query(
    `SELECT a.*, u.full_name, u.email, u.phone, u.district, u.address
     FROM collector_applications a
     JOIN users u ON u.id = a.user_id
     WHERE a.status = 'pending'
     ORDER BY a.created_at ASC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
};

const setDecision = async (clientOrPool, id, status, rejection_reason, reviewed_by) => {
  const db = clientOrPool || pool;
  const result = await db.query(
    `UPDATE collector_applications
       SET status = $2,
           rejection_reason = $3,
           reviewed_at = NOW(),
           reviewed_by = $4
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [id, status, rejection_reason || null, reviewed_by || null],
  );
  return result.rows[0];
};

const countPending = async () => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c FROM collector_applications WHERE status = 'pending'`,
  );
  return result.rows[0].c;
};

module.exports = {
  create,
  findPendingByUserId,
  findById,
  listPending,
  setDecision,
  countPending,
};
