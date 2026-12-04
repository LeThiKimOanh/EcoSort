const pool = require("../config/db");

const emptySummary = { average: null, count: 0 };

const isMissingTable = (err) => err?.code === "42P01";

const summaryForCollector = async (collectorId) => {
  if (!collectorId) return emptySummary;
  try {
    const result = await pool.query(
      `
        SELECT ROUND(AVG(stars)::numeric, 1) AS average,
               COUNT(*)::int AS count
        FROM collection_ratings
        WHERE collector_id = $1::uuid
      `,
      [collectorId],
    );
    const row = result.rows[0] || {};
    const count = Number(row.count || 0);
    const average = count ? Number(row.average) : null;
    return {
      average: Number.isFinite(average) ? average : null,
      count,
    };
  } catch (err) {
    if (isMissingTable(err)) return emptySummary;
    throw err;
  }
};

const summariesForCollectors = async (collectorIds) => {
  const ids = [...new Set(collectorIds.filter(Boolean))];
  if (!ids.length) return {};
  try {
    const result = await pool.query(
      `
        SELECT collector_id,
               ROUND(AVG(stars)::numeric, 1) AS average,
               COUNT(*)::int AS count
        FROM collection_ratings
        WHERE collector_id = ANY($1::uuid[])
        GROUP BY collector_id
      `,
      [ids],
    );
    return Object.fromEntries(
      result.rows.map((row) => [
        row.collector_id,
        {
          average: Number(row.average),
          count: Number(row.count || 0),
        },
      ]),
    );
  } catch (err) {
    if (isMissingTable(err)) return {};
    throw err;
  }
};

const findByPostId = async (postId) => {
  try {
    const result = await pool.query(
      `
        SELECT id, transaction_id, post_id, resident_id, collector_id,
               stars, comment, created_at
        FROM collection_ratings
        WHERE post_id = $1::uuid
      `,
      [postId],
    );
    return result.rows[0] || null;
  } catch (err) {
    if (isMissingTable(err)) return null;
    throw err;
  }
};

const create = async ({
  transactionId,
  postId,
  residentId,
  collectorId,
  stars,
  comment,
}) => {
  const result = await pool.query(
    `
      INSERT INTO collection_ratings (
        transaction_id, post_id, resident_id, collector_id, stars, comment
      )
      VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, NULLIF($6, ''))
      RETURNING id, stars, comment, created_at
    `,
    [transactionId, postId, residentId, collectorId, stars, comment || ""],
  );
  return result.rows[0];
};

const listRecentForCollector = async (collectorId, limit = 8) => {
  const summary = await summaryForCollector(collectorId);
  try {
    const result = await pool.query(
      `
        SELECT r.stars,
               r.comment,
               r.created_at,
               r.post_id,
               u.full_name AS resident_name
        FROM collection_ratings r
        JOIN users u ON u.id = r.resident_id
        WHERE r.collector_id = $1::uuid
        ORDER BY r.created_at DESC
        LIMIT $2
      `,
      [collectorId, limit],
    );
    return { ...summary, items: result.rows };
  } catch (err) {
    if (isMissingTable(err)) return { ...emptySummary, items: [] };
    throw err;
  }
};

module.exports = {
  summaryForCollector,
  summariesForCollectors,
  findByPostId,
  create,
  listRecentForCollector,
};
