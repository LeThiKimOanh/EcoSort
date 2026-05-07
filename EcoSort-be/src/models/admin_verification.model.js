const pool = require("../config/db");

const create = async (admin_id, otp_code, expired_at) => {
  const result = await pool.query(
    `INSERT INTO admin_verifications (admin_id, otp_code, expired_at)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [admin_id, otp_code, expired_at],
  );
  return result.rows[0];
};

const findLatestByAdminId = async (admin_id) => {
  const result = await pool.query(
    `SELECT * FROM admin_verifications
     WHERE admin_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [admin_id],
  );
  return result.rows[0];
};

const deleteByAdminId = async (admin_id) => {
  await pool.query(`DELETE FROM admin_verifications WHERE admin_id = $1`, [
    admin_id,
  ]);
};

module.exports = {
  create,
  findLatestByAdminId,
  deleteByAdminId,
};
