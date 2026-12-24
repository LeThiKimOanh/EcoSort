const pool = require("../config/db");

const createUser = async (full_name, email, phone, password) => {
  const result = await pool.query(
    `INSERT INTO users (full_name, email, phone, password, is_verified)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING *`,
    [full_name, email, phone, password],
  );
  return result.rows[0];
};

const findUserByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email,
  ]);
  return result.rows[0];
};

const findUserById = async (id) => {
  const result = await pool.query(`SELECT * FROM users WHERE id = $1`, [id]);
  return result.rows[0];
};

const findUserByPhone = async (phone) => {
  if (!phone) return null;
  const result = await pool.query(`SELECT * FROM users WHERE phone = $1`, [
    phone,
  ]);
  return result.rows[0];
};

const updateProfileFields = async (id, fields) => {
  const allowed = ["full_name", "date_of_birth", "district", "address"];
  const entries = Object.entries(fields).filter(
    ([k, v]) => allowed.includes(k) && v !== undefined,
  );
  if (entries.length === 0) {
    return findUserById(id);
  }
  const setClause = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
  const values = entries.map(([, v]) => v);
  const result = await pool.query(
    `UPDATE users SET ${setClause} WHERE id = $1 RETURNING *`,
    [id, ...values],
  );
  return result.rows[0];
};

const updateEmail = async (id, email) => {
  const result = await pool.query(
    `UPDATE users SET email = $2 WHERE id = $1 RETURNING *`,
    [id, email],
  );
  return result.rows[0];
};

const updatePhone = async (id, phone) => {
  const result = await pool.query(
    `UPDATE users SET phone = $2 WHERE id = $1 RETURNING *`,
    [id, phone],
  );
  return result.rows[0];
};

const updateAvatarUrl = async (id, avatar_url) => {
  const result = await pool.query(
    `UPDATE users SET avatar_url = $2 WHERE id = $1 RETURNING *`,
    [id, avatar_url],
  );
  return result.rows[0];
};

const updateCollectorState = async (clientOrPool, id, patch) => {
  const db = clientOrPool || pool;
  const sets = [];
  const vals = [];
  let i = 1;

  if (patch.collector_status !== undefined) {
    sets.push(`collector_status = $${i++}`);
    vals.push(patch.collector_status);
  }
  if (patch.role !== undefined) {
    sets.push(`role = $${i++}`);
    vals.push(patch.role);
  }
  if (patch.collector_rejection_reason !== undefined) {
    sets.push(`collector_rejection_reason = $${i++}`);
    vals.push(patch.collector_rejection_reason);
  }
  if (patch.revoke_request_locked_until !== undefined) {
    sets.push(`revoke_request_locked_until = $${i++}`);
    vals.push(patch.revoke_request_locked_until);
  }
  if (patch.collector_cycle_started_at !== undefined) {
    sets.push(`collector_cycle_started_at = $${i++}`);
    vals.push(patch.collector_cycle_started_at);
  }
  if (!sets.length) {
    const r = await db.query(`SELECT * FROM users WHERE id = $1`, [id]);
    return r.rows[0];
  }
  vals.push(id);
  const result = await db.query(
    `UPDATE users SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $${i} RETURNING *`,
    vals,
  );
  return result.rows[0];
};

const clearRevokeLockIfExpired = async (id) => {
  await pool.query(
    `UPDATE users
     SET revoke_request_locked_until = NULL
     WHERE id = $1
       AND revoke_request_locked_until IS NOT NULL
       AND revoke_request_locked_until <= NOW()`,
    [id],
  );
};

const setRevokeLockUntil = async (id, until) => {
  const result = await pool.query(
    `UPDATE users SET revoke_request_locked_until = $2, updated_at = NOW()
     WHERE id = $1 RETURNING revoke_request_locked_until`,
    [id, until],
  );
  return result.rows[0]?.revoke_request_locked_until ?? null;
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  findUserByPhone,
  updateProfileFields,
  updateEmail,
  updatePhone,
  updateAvatarUrl,
  updateCollectorState,
  clearRevokeLockIfExpired,
  setRevokeLockUntil,
};
