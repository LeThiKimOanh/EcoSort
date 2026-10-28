const pool = require("../config/db");

const POINT_TYPES = ["SCRAP_BUYER", "RECYCLING", "BIN", "OTHER"];
const WASTE_TYPES = [
  "plastic",
  "paper",
  "metal",
  "glass",
  "organic",
  "electronic",
  "general",
];

const COLUMNS = `
  id, name, point_type, address, latitude, longitude, phone,
  opening_hours, waste_types, description, image_url, is_active,
  created_at, updated_at
`;

/** Điểm đang hoạt động gần một vị trí (công khai cho người dùng đã đăng nhập). */
const findNearby = async (
  latitude,
  longitude,
  { radiusKm = 10, wasteType = null, limit = 100 } = {},
) => {
  const safeRadius = Math.min(Math.max(Number(radiusKm) || 10, 1), 100);
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);

  const result = await pool.query(
    `
    SELECT *
    FROM (
      SELECT
        ${COLUMNS},
        (
          6371 * acos(
            LEAST(1, GREATEST(-1,
              cos(radians($1)) * cos(radians(latitude))
              * cos(radians(longitude) - radians($2))
              + sin(radians($1)) * sin(radians(latitude))
            ))
          )
        ) AS distance
      FROM collection_points
      WHERE is_active = TRUE
        AND ($4::text IS NULL OR $4::text = ANY(waste_types))
    ) p
    WHERE p.distance <= $3
    ORDER BY p.distance ASC
    LIMIT $5
    `,
    [latitude, longitude, safeRadius, wasteType, safeLimit],
  );
  return result.rows;
};

const listAll = async ({ keyword = "" } = {}) => {
  const kw = String(keyword || "").trim();
  const result = await pool.query(
    `
    SELECT ${COLUMNS}
    FROM collection_points
    WHERE $1 = ''
       OR name ILIKE '%' || $1 || '%'
       OR address ILIKE '%' || $1 || '%'
    ORDER BY created_at DESC
    `,
    [kw],
  );
  return result.rows;
};

const create = async (d) => {
  const result = await pool.query(
    `
    INSERT INTO collection_points
      (name, point_type, address, latitude, longitude, phone,
       opening_hours, waste_types, description, image_url, is_active)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING ${COLUMNS}
    `,
    [
      d.name,
      d.pointType,
      d.address,
      d.latitude,
      d.longitude,
      d.phone,
      d.openingHours,
      d.wasteTypes,
      d.description,
      d.imageUrl,
      d.isActive,
    ],
  );
  return result.rows[0];
};

const update = async (id, d) => {
  const result = await pool.query(
    `
    UPDATE collection_points SET
      name = $2, point_type = $3, address = $4, latitude = $5, longitude = $6,
      phone = $7, opening_hours = $8, waste_types = $9, description = $10,
      image_url = $11, is_active = $12, updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING ${COLUMNS}
    `,
    [
      id,
      d.name,
      d.pointType,
      d.address,
      d.latitude,
      d.longitude,
      d.phone,
      d.openingHours,
      d.wasteTypes,
      d.description,
      d.imageUrl,
      d.isActive,
    ],
  );
  return result.rows[0] || null;
};

const remove = async (id) => {
  const result = await pool.query(
    `DELETE FROM collection_points WHERE id = $1::uuid RETURNING id`,
    [id],
  );
  return result.rows[0] || null;
};

module.exports = {
  POINT_TYPES,
  WASTE_TYPES,
  findNearby,
  listAll,
  create,
  update,
  remove,
};
