const pool = require("../config/db");

const KG_PER_UNIT = { kg: 1, ta: 100, tan: 1000 };

const createCompleted = async (client, data) => {
  const inserted = await client.query(
    `
      INSERT INTO collection_transactions (
        post_id, collector_id, resident_id,
        collector_name, collector_phone, resident_name, resident_phone,
        address, payment_method, total_amount, status, completed_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'cash',$9,'completed',NOW())
      RETURNING *
    `,
    [
      data.postId,
      data.collectorId,
      data.residentId,
      data.collectorName,
      data.collectorPhone,
      data.residentName,
      data.residentPhone,
      data.address,
      data.totalAmount,
    ],
  );
  const transaction = inserted.rows[0];
  for (const line of data.lines) {
    await client.query(
      `
        INSERT INTO collection_transaction_lines (
          transaction_id, scrap_material_id, material_name, unit,
          weight, weight_kg, unit_price_vnd, min_price_vnd, max_price_vnd,
          line_amount, sort_order
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      `,
      [
        transaction.id,
        line.scrapMaterialId,
        line.materialName,
        line.unit,
        line.weight,
        line.weightKg,
        line.unitPriceVnd,
        line.minPriceVnd,
        line.maxPriceVnd,
        line.lineAmount,
        line.sortOrder,
      ],
    );
  }
  await client.query(
    `
      INSERT INTO collection_transaction_photos (
        transaction_id, kind, image_url, uploaded_by
      )
      VALUES ($1, 'scale', $2, $3)
    `,
    [transaction.id, data.imageUrl, data.collectorId],
  );
  return transaction;
};

const findReceiptByPost = async (postId, userId) => {
  const result = await pool.query(
    `
      SELECT *
      FROM collection_transactions
      WHERE post_id = $1::uuid
        AND (resident_id = $2::uuid OR collector_id = $2::uuid)
    `,
    [postId, userId],
  );
  const transaction = result.rows[0];
  if (!transaction) return null;
  const lines = await pool.query(
    `
      SELECT *
      FROM collection_transaction_lines
      WHERE transaction_id = $1
      ORDER BY sort_order ASC, id ASC
    `,
    [transaction.id],
  );
  const photos = await pool.query(
    `
      SELECT id, kind, image_url, created_at
      FROM collection_transaction_photos
      WHERE transaction_id = $1
      ORDER BY id ASC
    `,
    [transaction.id],
  );
  return { transaction, lines: lines.rows, photos: photos.rows };
};

const likeTerm = (value) =>
  `%${String(value).trim().replace(/[%_\\]/g, "\\$&")}%`;

const listForAdmin = async ({
  from = "",
  to = "",
  collector = "",
  resident = "",
  q = "",
  limit = 30,
  offset = 0,
}) => {
  const where = [];
  const params = [];
  if (from) {
    params.push(from);
    where.push(`t.completed_at >= $${params.length}::date`);
  }
  if (to) {
    params.push(to);
    where.push(`t.completed_at < ($${params.length}::date + INTERVAL '1 day')`);
  }
  if (collector) {
    params.push(likeTerm(collector));
    where.push(
      `(t.collector_name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(t.collector_phone, '') ILIKE $${params.length} ESCAPE '\\')`,
    );
  }
  if (resident) {
    params.push(likeTerm(resident));
    where.push(
      `(t.resident_name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(t.resident_phone, '') ILIKE $${params.length} ESCAPE '\\')`,
    );
  }
  if (q) {
    params.push(likeTerm(q));
    where.push(
      `(t.collector_name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(t.collector_phone, '') ILIKE $${params.length} ESCAPE '\\' OR t.resident_name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(t.resident_phone, '') ILIKE $${params.length} ESCAPE '\\' OR t.id::text ILIKE $${params.length} ESCAPE '\\')`,
    );
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM collection_transactions t ${whereSql}`,
    params,
  );
  const listParams = params.slice();
  listParams.push(limit, offset);
  const rows = await pool.query(
    `
      SELECT
        t.id,
        t.post_id,
        t.completed_at,
        t.collector_name,
        t.collector_phone,
        t.resident_name,
        t.resident_phone,
        t.address,
        t.payment_method,
        t.total_amount,
        (
          SELECT string_agg(l.material_name, ', ' ORDER BY l.sort_order, l.id)
          FROM collection_transaction_lines l
          WHERE l.transaction_id = t.id
        ) AS material_summary
      FROM collection_transactions t
      ${whereSql}
      ORDER BY t.completed_at DESC
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length}
    `,
    listParams,
  );
  return { total: count.rows[0]?.total || 0, rows: rows.rows };
};

const findForAdmin = async (id) => {
  const result = await pool.query(
    `SELECT * FROM collection_transactions WHERE id = $1::uuid`,
    [id],
  );
  const transaction = result.rows[0];
  if (!transaction) return null;
  const lines = await pool.query(
    `
      SELECT *
      FROM collection_transaction_lines
      WHERE transaction_id = $1
      ORDER BY sort_order ASC, id ASC
    `,
    [transaction.id],
  );
  const photos = await pool.query(
    `
      SELECT id, kind, image_url, created_at
      FROM collection_transaction_photos
      WHERE transaction_id = $1
      ORDER BY id ASC
    `,
    [transaction.id],
  );
  return { transaction, lines: lines.rows, photos: photos.rows };
};

module.exports = {
  KG_PER_UNIT,
  createCompleted,
  findReceiptByPost,
  listForAdmin,
  findForAdmin,
};
