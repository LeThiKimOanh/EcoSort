const pool = require("../config/db");

const getStats = async (userId) => {
  const result = await pool.query(
    `
    SELECT
      (
        SELECT COUNT(*)
        FROM scan_history
        WHERE user_id = $1
      ) AS ai_scans,

      (
        SELECT COUNT(*)
        FROM collection_posts
        WHERE user_id = $1
      ) AS pickup_posts,

      (
        SELECT COALESCE(
          (
            SELECT total_points
            FROM user_points
            WHERE user_id = $1
          ),
          0
        )
      ) AS green_score
    `,
    [userId],
  );

  return result.rows[0];
};
module.exports = {
  getStats,
};
