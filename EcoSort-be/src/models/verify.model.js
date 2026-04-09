const pool = require("../config/db");

const createVerify = async (user_id, otp, expired_at) => {
  const result = await pool.query(
    `INSERT INTO verifications (user_id, otp_code, expired_at)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [user_id, otp, expired_at]
  );

  return result.rows[0];
};

const findVerifyByUserId = async (user_id) => {
  const result = await pool.query(
    `SELECT * FROM verifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [user_id]
  );

  return result.rows[0];
};

const deleteVerify = async (user_id) => {
  await pool.query(`DELETE FROM verifications WHERE user_id = $1`, [user_id]);
};

module.exports = {
  createVerify,
  findVerifyByUserId,
  deleteVerify,
};