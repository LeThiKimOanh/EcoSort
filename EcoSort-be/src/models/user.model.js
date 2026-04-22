const pool = require("../config/db");

const createUser = async (full_name, email, phone, password) => {
  const result = await pool.query(
    `INSERT INTO users (full_name, email, phone, password)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [full_name, email, phone, password]
  );
  return result.rows[0];
};

const findUserByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
  return result.rows[0];
};

const findUserById = async (id) => {
  const result = await pool.query(`SELECT * FROM users WHERE id = $1`, [id]);
  return result.rows[0];
};

const findUserByPhone = async (phone) => {
  if (!phone) return null;
  const result = await pool.query(`SELECT * FROM users WHERE phone = $1`, [phone]);
  return result.rows[0];
};

const updateProfileFields = async (id, fields) => {
  const allowed = ["full_name", "date_of_birth", "district", "address"];
  const entries = Object.entries(fields).filter(
    ([k, v]) => allowed.includes(k) && v !== undefined
  );
  if (entries.length === 0) {
    return findUserById(id);
  }
  const setClause = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
  const values = entries.map(([, v]) => v);
  const result = await pool.query(
    `UPDATE users SET ${setClause} WHERE id = $1 RETURNING *`,
    [id, ...values]
  );
  return result.rows[0];
};

const updateEmail = async (id, email) => {
  const result = await pool.query(
    `UPDATE users SET email = $2 WHERE id = $1 RETURNING *`,
    [id, email]
  );
  return result.rows[0];
};

const updatePhone = async (id, phone) => {
  const result = await pool.query(
    `UPDATE users SET phone = $2 WHERE id = $1 RETURNING *`,
    [id, phone]
  );
  return result.rows[0];
};

const updateAvatarUrl = async (id, avatar_url) => {
  const result = await pool.query(
    `UPDATE users SET avatar_url = $2 WHERE id = $1 RETURNING *`,
    [id, avatar_url]
  );
  return result.rows[0];
};

const findUserById = async (id) => {
  const result = await pool.query(
    `SELECT * FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0];
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
<<<<<<< HEAD
};
=======
  findUserByPhone,
  updateProfileFields,
  updateEmail,
  updatePhone,
  updateAvatarUrl,
};
>>>>>>> origin/backup-Cuong-EcoSoft-feature
