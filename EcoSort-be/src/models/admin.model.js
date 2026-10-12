const pool = require("../config/db");

const create = async ({ full_name, email, phone, password }) => {
  const result = await pool.query(
    `INSERT INTO admins (full_name, email, phone, password, is_verified)
     VALUES ($1, $2, $3, $4, FALSE)
     RETURNING *`,
    [full_name, email, phone || null, password],
  );
  return result.rows[0];
};

const findByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM admins WHERE email = $1`, [
    email,
  ]);
  return result.rows[0];
};

const findById = async (id) => {
  const result = await pool.query(`SELECT * FROM admins WHERE id = $1`, [id]);
  return result.rows[0];
};

const setVerified = async (id) => {
  const result = await pool.query(
    `UPDATE admins SET is_verified = TRUE, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id],
  );
  return result.rows[0];
};

const updateProfile = async (id, { full_name, phone, email }) => {
  const sets = [];
  const vals = [];
  let i = 1;
  if (full_name !== undefined) {
    sets.push(`full_name = $${i++}`);
    vals.push(full_name);
  }
  if (email !== undefined) {
    sets.push(`email = $${i++}`);
    vals.push(email);
  }
  if (phone !== undefined) {
    sets.push(`phone = $${i++}`);
    vals.push(phone);
  }
  if (!sets.length) return findById(id);
  vals.push(id);
  const result = await pool.query(
    `UPDATE admins SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $${i} RETURNING *`,
    vals,
  );
  return result.rows[0];
};

const updateAvatarUrl = async (id, avatar_url) => {
  const result = await pool.query(
    `UPDATE admins SET avatar_url = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, avatar_url],
  );
  return result.rows[0];
};

module.exports = {
  create,
  findByEmail,
  findById,
  setVerified,
  updateProfile,
  updateAvatarUrl,
};
