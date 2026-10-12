const pool = require("../config/db");

const upsertPendingChange = async (user_id, change_type, new_value, otp_code, expired_at) => {
  await pool.query(
    `INSERT INTO profile_contact_changes (user_id, change_type, new_value, otp_code, expired_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, change_type)
     DO UPDATE SET new_value = EXCLUDED.new_value, otp_code = EXCLUDED.otp_code,
                   expired_at = EXCLUDED.expired_at, created_at = NOW()`,
    [user_id, change_type, new_value, otp_code, expired_at]
  );
};

const findPending = async (user_id, change_type) => {
  const result = await pool.query(
    `SELECT * FROM profile_contact_changes WHERE user_id = $1 AND change_type = $2`,
    [user_id, change_type]
  );
  return result.rows[0];
};

const deletePending = async (user_id, change_type) => {
  await pool.query(
    `DELETE FROM profile_contact_changes WHERE user_id = $1 AND change_type = $2`,
    [user_id, change_type]
  );
};

module.exports = {
  upsertPendingChange,
  findPending,
  deletePending,
};
