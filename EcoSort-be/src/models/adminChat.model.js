const pool = require("../config/db");

const CHAT_JOINS = `
  FROM chat_conversations c
  JOIN collection_post_offers o ON o.id = c.offer_id
  JOIN collection_posts cp ON cp.id = o.post_id
  JOIN users owner ON owner.id = cp.user_id
  JOIN users collector ON collector.id = o.collector_id
`;

const buildFilters = ({ search, status }) => {
  const clauses = [];
  const values = [];

  if (status) {
    values.push(status);
    clauses.push(`c.status = $${values.length}::varchar`);
  }
  if (search) {
    values.push(`%${search}%`);
    const parameter = `$${values.length}`;
    clauses.push(`(
      c.id::text ILIKE ${parameter}
      OR o.id::text ILIKE ${parameter}
      OR cp.id::text ILIKE ${parameter}
      OR owner.full_name ILIKE ${parameter}
      OR collector.full_name ILIKE ${parameter}
    )`);
  }
  return {
    where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    values,
  };
};

const listChats = async ({ search = "", status = "", limit, offset }) => {
  const { where, values } = buildFilters({ search, status });
  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      ${CHAT_JOINS}
      ${where}
    `,
    values,
  );
  const pageValues = [...values, limit, offset];
  const result = await pool.query(
    `
      SELECT c.id AS conversation_id,
             c.offer_id,
             UPPER(c.status) AS status,
             c.created_at,
             c.closed_at,
             o.id AS offer_code,
             cp.id AS post_id,
             cp.title AS post_title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             cp.address,
             UPPER(COALESCE(
               to_jsonb(cp)->>'collection_status',
               to_jsonb(cp)->>'status'
             )) AS transaction_status,
             owner.id AS owner_id,
             owner.full_name AS owner_name,
             owner.phone AS owner_phone,
             owner.avatar_url AS owner_avatar_url,
             collector.id AS collector_id,
             collector.full_name AS collector_name,
             collector.phone AS collector_phone,
             collector.avatar_url AS collector_avatar_url,
             latest.message AS last_message,
             latest.message_type AS last_message_type,
             latest.image_url AS last_image_url,
             latest.created_at AS last_message_at
      ${CHAT_JOINS}
      LEFT JOIN LATERAL (
        SELECT m.message, m.message_type, m.image_url, m.created_at
        FROM chat_messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT 1
      ) latest ON TRUE
      ${where}
      ORDER BY COALESCE(latest.created_at, c.created_at) DESC, c.id DESC
      LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}
    `,
    pageValues,
  );

  return {
    items: result.rows,
    total: countResult.rows[0]?.total || 0,
  };
};

const getChatById = async (conversationId) => {
  const result = await pool.query(
    `
      SELECT c.id AS conversation_id,
             c.offer_id,
             UPPER(c.status) AS status,
             c.created_at,
             c.closed_at,
             o.id AS offer_code,
             cp.id AS post_id,
             cp.title AS post_title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             cp.address,
             UPPER(COALESCE(
               to_jsonb(cp)->>'collection_status',
               to_jsonb(cp)->>'status'
             )) AS transaction_status,
             cp.created_at AS post_created_at,
             cp.updated_at AS post_updated_at,
             to_jsonb(cp)->>'collector_arrived_at' AS collector_arrived_at,
             to_jsonb(cp)->>'collector_completed_at' AS collector_completed_at,
             to_jsonb(cp)->>'resident_confirmed_at' AS resident_confirmed_at,
             owner.id AS owner_id,
             owner.full_name AS owner_name,
             owner.phone AS owner_phone,
             owner.avatar_url AS owner_avatar_url,
             collector.id AS collector_id,
             collector.full_name AS collector_name,
             collector.phone AS collector_phone,
             collector.avatar_url AS collector_avatar_url
      ${CHAT_JOINS}
      WHERE c.id = $1::uuid
    `,
    [conversationId],
  );
  return result.rows[0] || null;
};

const listMessages = async (conversationId, { limit, offset }) => {
  const conversationResult = await pool.query(
    "SELECT id FROM chat_conversations WHERE id = $1::uuid",
    [conversationId],
  );
  if (!conversationResult.rowCount) return null;

  const result = await pool.query(
    `
      SELECT m.id,
             m.sender_id,
             sender.full_name AS sender_name,
             sender.avatar_url AS sender_avatar_url,
             m.message,
             m.message_type,
             m.image_url,
             m.created_at
      FROM chat_messages m
      JOIN users sender ON sender.id = m.sender_id
      WHERE m.conversation_id = $1::uuid
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $2 OFFSET $3
    `,
    [conversationId, limit + 1, offset],
  );
  const hasMore = result.rows.length > limit;
  return {
    items: result.rows.slice(0, limit).reverse(),
    hasMore,
  };
};

module.exports = { getChatById, listChats, listMessages };
