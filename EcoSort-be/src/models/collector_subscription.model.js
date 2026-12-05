const pool = require("../config/db");

const getByUserId = async (userId, clientOrPool = pool) => {
  const result = await clientOrPool.query(
    `SELECT * FROM collector_subscriptions WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] || null;
};

const createTrialIfMissing = async (client, userId) => {
  const result = await client.query(
    `INSERT INTO collector_subscriptions (user_id, status, starts_at, ends_at)
     VALUES ($1, 'TRIAL', NOW(), NOW() + INTERVAL '1 month')
     ON CONFLICT (user_id) DO NOTHING
     RETURNING *`,
    [userId],
  );
  return result.rows[0] || getByUserId(userId, client);
};

const listPaymentsByUserId = async (userId) => {
  const result = await pool.query(
    `SELECT id, payment_code, amount, amount_received, status,
            bank_transaction_id, receipt_url, submitted_at, confirmed_at,
            confirmed_by, rejection_reason, created_at
     FROM collector_payments
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows;
};

module.exports = {
  getByUserId,
  createTrialIfMissing,
  listPaymentsByUserId,
};
