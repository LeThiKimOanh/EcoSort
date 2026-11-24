const pool = require("../config/db");

const normalizeImages = (images, imageUrl) => {
  let parsed = [];

  /* PostgreSQL ARRAY */
  if (Array.isArray(images)) {
    parsed = images;
  } else if (typeof images === "string") {
    /* STRING */
    try {
      /* JSON STRING */
      parsed = JSON.parse(images);
    } catch {
      /* PG ARRAY STRING */
      parsed = images.replace(/[{}]/g, "").split(",");
    }
  }

  /* FILTER INVALID */
  parsed = parsed.filter(
    (img) =>
      typeof img === "string" &&
      img.trim() !== "" &&
      img !== "null" &&
      img.startsWith("http"),
  );

  /* FALLBACK */
  if (parsed.length === 0 && imageUrl) {
    parsed = [imageUrl];
  }

  return parsed;
};
const nullIfBlank = (value) => {
  if (value == null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return value;
};

const normalizeDate = (value) => nullIfBlank(value);
const normalizeTime = (value) => nullIfBlank(value);
const normalizeText = (value) => nullIfBlank(value);
const normalizeNumber = (value) => {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** Canonical flow for filters (handles blank strings + legacy OPEN/ASSIGNED/… before migration). */
const sqlEffectivePostFlow = (alias) => {
  const p = alias ? `${alias}.` : "";
  const u = `UPPER(COALESCE(NULLIF(TRIM(${p}collection_status), ''), NULLIF(TRIM(${p}status::text), '')))`;
  return `(CASE ${u}
    WHEN 'ASSIGNED' THEN 'COLLECTING'
    WHEN 'OPEN' THEN 'WAITING_COLLECTOR'
    WHEN 'PENDING_USER_CONFIRM' THEN 'WAITING_COLLECTOR'
    WHEN 'COLLECTED' THEN 'COLLECTING'
    ELSE ${u}
  END)`;
};

/** Same normalization as sqlEffectivePostFlow but uses only `status` (DBs without collection_status). */
const sqlFlowFromStatusOnly = (alias) => {
  const p = alias ? `${alias}.` : "";
  const u = `UPPER(NULLIF(TRIM(${p}status::text), ''))`;
  return `(CASE ${u}
    WHEN 'ASSIGNED' THEN 'COLLECTING'
    WHEN 'OPEN' THEN 'WAITING_COLLECTOR'
    WHEN 'PENDING_USER_CONFIRM' THEN 'WAITING_COLLECTOR'
    WHEN 'COLLECTED' THEN 'COLLECTING'
    ELSE ${u}
  END)`;
};

const createPost = async (data) => {
  const {
    userId,
    scanId,
    title,
    caption,
    description,
    wasteType,
    quantityValue,
    quantityUnit,
    imageUrl,
    images,
    address,
    currentLocationName,
    latitude,
    longitude,
    startDate,
    endDate,
    pickupDate,
    pickupTimeFrom,
    pickupTimeTo,
    contactPhone,
    ecoPoints,
  } = data;
  const finalImages = Array.isArray(images)
    ? images.filter(
        (img) =>
          typeof img === "string" &&
          img.trim() !== "" &&
          img.startsWith("http"),
      )
    : [];

  if (finalImages.length === 0 && imageUrl) {
    finalImages.push(imageUrl);
  }

  const values = [
    userId,
    normalizeNumber(scanId),
    title,
    normalizeText(caption),
    normalizeText(description),
    wasteType,
    normalizeNumber(quantityValue),
    normalizeText(quantityUnit),
    normalizeText(imageUrl),
    Array.isArray(images) && images.length ? images : null,
    address,
    normalizeText(currentLocationName),
    normalizeNumber(latitude),
    normalizeNumber(longitude),
    normalizeDate(startDate),
    normalizeDate(endDate),
    normalizeDate(pickupDate),
    normalizeTime(pickupTimeFrom),
    normalizeTime(pickupTimeTo),
    normalizeText(contactPhone),
    normalizeNumber(ecoPoints) || 0,
  ];

  let result;
  try {
    result = await pool.query(
      `
        INSERT INTO collection_posts (
          user_id,
          scan_id,
          title,
          caption,
          description,
          waste_type,
          quantity_value,
          quantity_unit,
          image_url,
          images,
          address,
          current_location_name,
          latitude,
          longitude,
          start_date,
          end_date,
          pickup_date,
          pickup_time_from,
          pickup_time_to,
          contact_phone,
          eco_points,
          status,
          approval_status,
          collection_status
        )
        VALUES (
          $1,$2,$3,$4,$5,
          $6,$7,$8,$9,$10,
          $11,$12,$13,$14,$15,
          $16,$17,$18,$19,$20,
          $21,'WAITING_COLLECTOR',$22,$23
        )
        RETURNING *
        `,
      [
        userId,
        scanId,
        title,
        caption,
        description,
        wasteType,
        quantityValue,
        quantityUnit,
        finalImages?.[0] || null,
        finalImages,
        address,
        currentLocationName,
        latitude,
        longitude,
        startDate,
        endDate,
        pickupDate,
        pickupTimeFrom,
        pickupTimeTo,
        contactPhone,
        ecoPoints,
        "PENDING",
        "WAITING_COLLECTOR",
      ],
    );
  } catch (err) {
    // Backward-compatible fallback for DBs without approval/collection_status columns.
    if (err?.code !== "42703") throw err;
    result = await pool.query(
      `
        INSERT INTO collection_posts (
          user_id,
          scan_id,
          title,
          caption,
          description,
          waste_type,
          quantity_value,
          quantity_unit,
          image_url,
          images,
          address,
          current_location_name,
          latitude,
          longitude,
          start_date,
          end_date,
          pickup_date,
          pickup_time_from,
          pickup_time_to,
          contact_phone,
          eco_points
        )
        VALUES (
          $1,$2,$3,$4,$5,
          $6,$7,$8,$9,$10,
          $11,$12,$13,$14,$15,
          $16,$17,$18,$19,$20,
          $21
        )
        RETURNING *
        `,
      [
        userId,
        scanId,
        title,
        caption,
        description,
        wasteType,
        quantityValue,
        quantityUnit,
        finalImages?.[0] || null,
        finalImages,
        address,
        currentLocationName,
        latitude,
        longitude,
        startDate,
        endDate,
        pickupDate,
        pickupTimeFrom,
        pickupTimeTo,
        contactPhone,
        ecoPoints,
      ],
    );
  }

  return result.rows[0];
};

/* =========================
   GET ALL POSTS
========================= */
const getAllPosts = async (viewerId) => {
  const likedSelect = viewerId
    ? `, EXISTS (
        SELECT 1 FROM collection_post_likes l
        WHERE l.post_id = cp.id AND l.user_id = $1::uuid
      ) AS is_liked`
    : `, FALSE AS is_liked`;
  const params = viewerId ? [viewerId] : [];
  let result;
  try {
    result = await pool.query(
      `
      SELECT
        cp.*,

        u.full_name,

        u.avatar_url,

        EXTRACT(
          EPOCH FROM (
            NOW() - cp.created_at
          )
        ) AS seconds_ago
        ${likedSelect}

      FROM collection_posts cp
      

      JOIN users u
        ON cp.user_id = u.id

      WHERE cp.approval_status = 'APPROVED'
      ORDER BY cp.created_at DESC
    `,
      params,
    );
  } catch (err) {
    if (err?.code !== "42703") throw err;
    result = await pool.query(
      `
      SELECT
        cp.*,
        u.full_name,
        u.avatar_url,
        EXTRACT(
          EPOCH FROM (
            NOW() - cp.created_at
          )
        ) AS seconds_ago
        ${likedSelect}
      FROM collection_posts cp
      JOIN users u
        ON cp.user_id = u.id
      WHERE cp.status IS DISTINCT FROM 'CANCELLED'
      ORDER BY cp.created_at DESC
    `,
      params,
    );
  }

  return result.rows.map((post) => ({
    ...post,
    is_liked: Boolean(post.is_liked),
    images: normalizeImages(post.images, post.image_url),
  }));
};

const getPostById = async (id, viewerId) => {
  const likedSelect = viewerId
    ? `, EXISTS (
        SELECT 1 FROM collection_post_likes l
        WHERE l.post_id = cp.id AND l.user_id = $2::uuid
      ) AS is_liked`
    : `, FALSE AS is_liked`;
  const params = viewerId ? [id, viewerId] : [id];
  const result = await pool.query(
    `
        SELECT
          cp.*,

          u.full_name,

          u.avatar_url,

          EXTRACT(
            EPOCH FROM (
              NOW() - cp.created_at
            )
          ) AS seconds_ago
          ${likedSelect}

        FROM collection_posts cp

        JOIN users u
          ON cp.user_id = u.id

        WHERE cp.id = $1::uuid
        `,
    params,
  );

  const post = result.rows[0];

  if (!post) return null;

  return {
    ...post,
    is_liked: Boolean(post.is_liked),
    images: normalizeImages(post.images, post.image_url),
  };
};
const getMyPosts = async (userId) => {
  const result = await pool.query(
    `
        SELECT
          cp.*,

          u.full_name,

          u.avatar_url,

          EXTRACT(
            EPOCH FROM (
              NOW() - cp.created_at
            )
          ) AS seconds_ago

        FROM collection_posts cp

        JOIN users u
          ON cp.user_id = u.id

        WHERE cp.user_id = $1::uuid

        ORDER BY cp.created_at DESC
        `,
    [userId],
  );

  return result.rows.map((post) => ({
    ...post,

    images: normalizeImages(post.images, post.image_url),
  }));
};
const likePost = async (postId) => {
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET likes_count =
        likes_count + 1

      WHERE id = $1

      RETURNING likes_count
      `,
    [postId],
  );

  return result.rows[0];
};

const increaseCommentCount = async (postId) => {
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET comments_count =
        comments_count + 1

      WHERE id = $1

      RETURNING comments_count
      `,
    [postId],
  );

  return result.rows[0];
};
const sharePost = async (postId) => {
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET shares_count =
        shares_count + 1

      WHERE id = $1

      RETURNING shares_count
      `,
    [postId],
  );

  return result.rows[0];
};
const toggleLikePost = async (postId, userId) => {
  const existing = await pool.query(
    `
      SELECT *
      FROM collection_post_likes
      WHERE post_id = $1::uuid
      AND user_id = $2::uuid
      `,
    [postId, userId],
  );

  /* LIKE — mỗi tài khoản chỉ like một lần, không bỏ like */
  if (existing.rows.length > 0) {
    return {
      liked: true,
      alreadyLiked: true,
    };
  }
  await pool.query(
    `
    INSERT INTO collection_post_likes (
      post_id,
      user_id
    )
    VALUES ($1::uuid, $2::uuid)
    `,
    [postId, userId],
  );

  await pool.query(
    `
    UPDATE collection_posts
    SET likes_count =
      likes_count + 1
    WHERE id = $1
    `,
    [postId],
  );

  return {
    liked: true,
  };
};

const createComment = async (postId, userId, content) => {
  const result = await pool.query(
    `
      INSERT INTO collection_post_comments (
        post_id,
        user_id,
        content
      )
      VALUES ($1::uuid, $2::uuid, $3::text)
      RETURNING *
      `,
    [postId, userId, content],
  );

  await pool.query(
    `
    UPDATE collection_posts
    SET comments_count =
      comments_count + 1
    WHERE id = $1
    `,
    [postId],
  );

  return result.rows[0];
};
const getComments = async (postId) => {
  const result = await pool.query(
    `
      SELECT
        c.*,
        u.full_name,
        u.avatar_url

      FROM collection_post_comments c

      JOIN users u
        ON c.user_id = u.id

      WHERE c.post_id = $1::uuid

      ORDER BY c.created_at DESC
      `,
    [postId],
  );

  return result.rows;
};
const approvePost = async (postId) => {
  let result;
  try {
    result = await pool.query(
      `
      UPDATE collection_posts
      SET approval_status = 'APPROVED'
      WHERE id = $1
      RETURNING *
      `,
      [postId],
    );
  } catch (err) {
    if (err?.code !== "42703") throw err;
    result = await pool.query(
      `
      UPDATE collection_posts
      SET status = 'WAITING_COLLECTOR'
      WHERE id = $1
      RETURNING *
      `,
      [postId],
    );
  }

  return result.rows[0];
};
const rejectPost = async (postId) => {
  let result;
  try {
    result = await pool.query(
      `
      UPDATE collection_posts
      SET approval_status = 'REJECTED'
      WHERE id = $1
      RETURNING *
      `,
      [postId],
    );
  } catch (err) {
    if (err?.code !== "42703") throw err;
    result = await pool.query(
      `
      UPDATE collection_posts
      SET status = 'CANCELLED'
      WHERE id = $1
      RETURNING *
      `,
      [postId],
    );
  }

  return result.rows[0];
};
const deletePost = async (postId) => {
  const result = await pool.query(
    `
    DELETE FROM collection_posts
    WHERE id = $1
    RETURNING *
    `,
    [postId],
  );

  return result.rows[0];
};
const getAllPostsForAdmin = async () => {
  const result = await pool.query(`
    SELECT
      cp.*,
      u.full_name,
      u.email

    FROM collection_posts cp

    JOIN users u
      ON cp.user_id = u.id

    ORDER BY cp.created_at DESC
  `);

  return result.rows.map((post) => ({
    ...post,
    images: normalizeImages(post.images, post.image_url),
  }));
};
const buildNearbyPostsSql = (flowExpr, approvalFilter) => `
    SELECT *
    FROM (
      SELECT
        cp.*,
        u.full_name,
        (
          6371 * acos(
            LEAST(
              1,
              GREATEST(
                -1,
                cos(radians($1)) * cos(radians(cp.latitude))
                * cos(radians(cp.longitude) - radians($2))
                + sin(radians($1)) * sin(radians(cp.latitude))
              )
            )
          )
        ) AS distance
      FROM collection_posts cp
      JOIN users u ON cp.user_id = u.id
      WHERE
        cp.latitude IS NOT NULL
        AND cp.longitude IS NOT NULL
        AND ($3::uuid IS NULL OR cp.user_id <> $3::uuid)
        AND ${flowExpr} = 'WAITING_COLLECTOR'
        ${approvalFilter}
    ) nearby
    WHERE nearby.distance <= $4
    ORDER BY nearby.distance ASC
    LIMIT $5
  `;

const getNearbyPosts = async (
  latitude,
  longitude,
  { excludeUserId = null, maxRadiusKm = 30, limit = 30 } = {},
) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 50);
  const safeRadius = Math.min(Math.max(Number(maxRadiusKm) || 30, 1), 100);

  const params = [latitude, longitude, excludeUserId, safeRadius, safeLimit];

  const attempts = [
    [sqlEffectivePostFlow("cp"), "AND cp.approval_status = 'APPROVED'"],
    [sqlFlowFromStatusOnly("cp"), "AND cp.approval_status = 'APPROVED'"],
    [
      sqlFlowFromStatusOnly("cp"),
      `AND (
        UPPER(NULLIF(TRIM(cp.status::text), '')) IN ('OPEN', 'WAITING_COLLECTOR', 'PENDING_USER_CONFIRM')
        OR cp.status IS NULL
      )`,
    ],
    [
      sqlFlowFromStatusOnly("cp"),
      "AND cp.status IS DISTINCT FROM 'CANCELLED'",
    ],
  ];

  let lastErr;
  for (const [flowExpr, approvalFilter] of attempts) {
    try {
      const result = await pool.query(
        buildNearbyPostsSql(flowExpr, approvalFilter),
        params,
      );
      return result.rows.map((post) => ({
        ...post,
        images: normalizeImages(post.images, post.image_url),
      }));
    } catch (err) {
      if (err?.code !== "42703") throw err;
      lastErr = err;
    }
  }

  throw lastErr;
};
const findPostById = async (postId) => {
  const result = await pool.query(
    `
      SELECT cp.*, u.full_name, u.avatar_url, u.phone
      FROM collection_posts cp
      JOIN users u ON cp.user_id = u.id
      WHERE cp.id = $1::uuid
      `,
    [postId],
  );
  return result.rows[0] || null;
};

const createOffer = async (client, { postId, collectorId, message }) => {
  const db = client || pool;
  const result = await db.query(
    `
      INSERT INTO collection_post_offers (post_id, collector_id, message)
      VALUES ($1::uuid, $2::uuid, $3::text)
      RETURNING *
      `,
    [postId, collectorId, message || null],
  );
  return result.rows[0];
};

const getOfferById = async (offerId) => {
  let result;
  try {
    result = await pool.query(
      `
        SELECT o.*,
               cp.user_id AS post_owner_id,
               COALESCE(cp.collection_status, cp.status) AS post_status,
               cp.title AS post_title,
               cp.waste_type,
               cp.quantity_value,
               cp.quantity_unit,
               cp.address,
               cp.contact_phone,
               cp.payment_method,
               cp.image_url,
               cp.images,
               cp.caption,
               cp.description,
               cp.latitude,
               cp.longitude,
               cp.created_at AS post_created_at,
               u.full_name AS collector_full_name,
               u.avatar_url AS collector_avatar_url,
               u.phone AS collector_phone
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        JOIN users u ON u.id = o.collector_id
        WHERE o.id = $1::uuid
        `,
      [offerId],
    );
  } catch (err) {
    if (err?.code !== "42703") throw err;
    result = await pool.query(
      `
        SELECT o.*,
               cp.user_id AS post_owner_id,
               cp.status AS post_status,
               cp.title AS post_title,
               cp.waste_type,
               cp.quantity_value,
               cp.quantity_unit,
               cp.address,
               cp.contact_phone,
               cp.payment_method,
               cp.image_url,
               cp.images,
               cp.caption,
               cp.description,
               cp.latitude,
               cp.longitude,
               cp.created_at AS post_created_at,
               u.full_name AS collector_full_name,
               u.avatar_url AS collector_avatar_url,
               u.phone AS collector_phone
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        JOIN users u ON u.id = o.collector_id
        WHERE o.id = $1::uuid
        `,
      [offerId],
    );
  }
  return result.rows[0] || null;
};

const listOffersForPostOwner = async (postId, ownerId) => {
  const result = await pool.query(
    `
      SELECT o.id,
             o.post_id,
             o.collector_id,
             o.status,
             o.message,
             o.created_at,
             o.updated_at,
             u.full_name AS collector_full_name,
             u.avatar_url AS collector_avatar_url,
             u.phone AS collector_phone,
             0::int AS collector_rating_count
      FROM collection_post_offers o
      JOIN collection_posts cp ON cp.id = o.post_id
      JOIN users u ON u.id = o.collector_id
      WHERE o.post_id = $1::uuid
        AND cp.user_id = $2::uuid
      ORDER BY o.created_at DESC
      `,
    [postId, ownerId],
  );
  return result.rows;
};

const updatePostStatus = async (
  client,
  { postId, status, collectorId, cancelReason },
) => {
  const db = client || pool;
  const params = [postId, status, collectorId || null, cancelReason || null];
  const sqlAttempts = [
    `
      UPDATE collection_posts
      SET collection_status = $2::varchar,
          status = $2::varchar,
          collector_id = COALESCE($3::uuid, collector_id),
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($4::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
    `
      UPDATE collection_posts
      SET collection_status = $2::varchar,
          collector_id = COALESCE($3::uuid, collector_id),
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($4::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
    `
      UPDATE collection_posts
      SET status = $2::varchar,
          collector_id = COALESCE($3::uuid, collector_id),
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($4::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
  ];
  let lastErr;
  for (const sql of sqlAttempts) {
    try {
      const result = await db.query(sql, params);
      return result.rows[0] || null;
    } catch (err) {
      if (err?.code !== "42703") throw err;
      lastErr = err;
    }
  }
  throw lastErr;
};

const updateOfferStatus = async (client, offerId, status) => {
  const db = client || pool;
  const result = await db.query(
    `
      UPDATE collection_post_offers
      SET status = $2::varchar, updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
    [offerId, status],
  );
  return result.rows[0] || null;
};

const rejectOtherOffersForPost = async (
  client,
  { postId, acceptedOfferId },
) => {
  const db = client || pool;
  await db.query(
    `
      UPDATE collection_post_offers
      SET status = 'rejected', updated_at = NOW()
      WHERE post_id = $1::uuid
        AND id <> $2::uuid
        AND status = 'pending'
      `,
    [postId, acceptedOfferId],
  );
};

const cancelPendingOffersForPost = async (client, postId) => {
  const db = client || pool;
  await db.query(
    `
      UPDATE collection_post_offers
      SET status = 'cancelled', updated_at = NOW()
      WHERE post_id = $1::uuid
        AND status = 'pending'
      `,
    [postId],
  );
};

const listAssignedForCollector = async (
  collectorId,
  { limit = 30, offset = 0 },
) => {
  const params = [collectorId, limit, offset];
  const sql = (flowExpr) => `
      SELECT cp.*,
             u.full_name AS owner_full_name,
             u.avatar_url AS owner_avatar_url,
             u.phone AS owner_phone
      FROM collection_posts cp
      JOIN users u ON u.id = cp.user_id
      WHERE cp.collector_id = $1::uuid
        AND ${flowExpr} = 'COLLECTING'
      ORDER BY cp.updated_at DESC
      LIMIT $2 OFFSET $3
      `;
  try {
    const result = await pool.query(sql(sqlEffectivePostFlow("cp")), params);
    return result.rows;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    const result = await pool.query(sql(sqlFlowFromStatusOnly("cp")), params);
    return result.rows;
  }
};

const listTransactionsForAdmin = async ({ status, limit = 50, offset = 0 }) => {
  const params = [limit, offset];
  let where = "";
  if (status) {
    params.push(status);
    where = `WHERE ${sqlEffectivePostFlow("cp")} = UPPER($3::text)`;
  }
  const result = await pool.query(
    `
      SELECT cp.id,
             COALESCE(cp.collection_status, cp.status) AS collection_status,
             cp.title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             cp.address,
             cp.contact_phone,
             cp.payment_method,
             cp.created_at,
             cp.updated_at,
             cp.cancel_reason,
             cp.user_id,
             cp.collector_id,
             owner.full_name AS owner_full_name,
             owner.phone AS owner_phone,
             collector.full_name AS collector_full_name,
             collector.phone AS collector_phone
      FROM collection_posts cp
      JOIN users owner ON owner.id = cp.user_id
      LEFT JOIN users collector ON collector.id = cp.collector_id
      ${where}
      ORDER BY cp.updated_at DESC
      LIMIT $1 OFFSET $2
      `,
    params,
  );
  return result.rows;
};

const markCollectorCompleted = async (client, { postId, collectorId }) => {
  const params = [postId, collectorId];
  const attempts = [
    `
      UPDATE collection_posts
      SET
        collection_status = 'COMPLETED',
        status = 'COMPLETED',
        collector_completed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND collector_id = $2::uuid
        AND ${sqlEffectivePostFlow(null)} = 'COLLECTING'
      RETURNING *
    `,
    `
      UPDATE collection_posts
      SET
        collection_status = 'COMPLETED',
        collector_completed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND collector_id = $2::uuid
        AND collection_status = 'COLLECTING'
      RETURNING *
    `,
    `
      UPDATE collection_posts
      SET
        status = 'COMPLETED',
        collector_completed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND collector_id = $2::uuid
        AND status = 'COLLECTING'
      RETURNING *
    `,
  ];

  if (!client) {
    let lastErr;
    for (const sql of attempts) {
      try {
        const result = await pool.query(sql, params);
        return result.rows[0] || null;
      } catch (err) {
        if (err?.code !== "42703") throw err;
        lastErr = err;
      }
    }
    throw lastErr;
  }

  let lastErr;
  for (let i = 0; i < attempts.length; i++) {
    const sp = `eco_mark_coll_${i}`;
    try {
      await client.query(`SAVEPOINT ${sp}`);
      const result = await client.query(attempts[i], params);
      await client.query(`RELEASE SAVEPOINT ${sp}`);
      return result.rows[0] || null;
    } catch (err) {
      await client.query(`ROLLBACK TO SAVEPOINT ${sp}`);
      if (err?.code !== "42703") throw err;
      lastErr = err;
    }
  }
  throw lastErr;
};

const confirmCompletedByOwner = async (client, { postId, ownerId }) => {
  const params = [postId, ownerId];
  const attempts = [
    `
      UPDATE collection_posts
      SET
        collection_status = 'COMPLETED',
        status = 'COMPLETED',
        resident_confirmed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND user_id = $2::uuid
        AND ${sqlEffectivePostFlow(null)} = 'COMPLETED'
        AND collector_completed_at IS NOT NULL
      RETURNING *
    `,
    `
      UPDATE collection_posts
      SET
        collection_status = 'COMPLETED',
        resident_confirmed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND user_id = $2::uuid
        AND collection_status = 'COMPLETED'
        AND collector_completed_at IS NOT NULL
      RETURNING *
    `,
    `
      UPDATE collection_posts
      SET
        status = 'COMPLETED',
        resident_confirmed_at = NOW(),
        updated_at = NOW()
      WHERE
        id = $1::uuid
        AND user_id = $2::uuid
        AND status = 'COMPLETED'
        AND collector_completed_at IS NOT NULL
      RETURNING *
    `,
  ];

  if (!client) {
    let lastErr;
    for (const sql of attempts) {
      try {
        const result = await pool.query(sql, params);
        return result.rows[0] || null;
      } catch (err) {
        if (err?.code !== "42703") throw err;
        lastErr = err;
      }
    }
    throw lastErr;
  }

  let lastErr;
  for (let i = 0; i < attempts.length; i++) {
    const sp = `eco_confirm_owner_${i}`;
    try {
      await client.query(`SAVEPOINT ${sp}`);
      const result = await client.query(attempts[i], params);
      await client.query(`RELEASE SAVEPOINT ${sp}`);
      return result.rows[0] || null;
    } catch (err) {
      await client.query(`ROLLBACK TO SAVEPOINT ${sp}`);
      if (err?.code !== "42703") throw err;
      lastErr = err;
    }
  }
  throw lastErr;
};

const listOwnerTransactions = async (ownerId, { limit = 30, offset = 0 }) => {
  const baseSql = (hiddenFilter) => `
      SELECT cp.*,
             collector.full_name AS collector_full_name,
             collector.avatar_url AS collector_avatar_url,
             collector.phone AS collector_phone
      FROM collection_posts cp
      LEFT JOIN users collector ON collector.id = cp.collector_id
      WHERE cp.user_id = $1::uuid
        ${hiddenFilter}
      ORDER BY cp.updated_at DESC
      LIMIT $2 OFFSET $3
      `;

  try {
    const result = await pool.query(
      baseSql("AND cp.owner_hidden_at IS NULL"),
      [ownerId, limit, offset],
    );
    return result.rows;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    const result = await pool.query(baseSql(""), [ownerId, limit, offset]);
    return result.rows;
  }
};

const hideFromOwnerHistory = async (postId, ownerId) => {
  try {
    const result = await pool.query(
      `
      UPDATE collection_posts
      SET owner_hidden_at = NOW(), updated_at = NOW()
      WHERE id = $1::uuid
        AND user_id = $2::uuid
        AND owner_hidden_at IS NULL
      RETURNING id
      `,
      [postId, ownerId],
    );
    return result.rows[0] || null;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    throw new Error(
      "Database chưa có cột owner_hidden_at. Chạy Database/migrate_history_hide.sql",
    );
  }
};

const hideFromCollectorHistory = async (postId, collectorId) => {
  try {
    const result = await pool.query(
      `
      UPDATE collection_posts
      SET collector_hidden_at = NOW(), updated_at = NOW()
      WHERE id = $1::uuid
        AND collector_id = $2::uuid
        AND collector_hidden_at IS NULL
      RETURNING id
      `,
      [postId, collectorId],
    );
    return result.rows[0] || null;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    throw new Error(
      "Database chưa có cột collector_hidden_at. Chạy Database/migrate_history_hide.sql",
    );
  }
};

const listCollectorHistory = async (
  collectorId,
  { status = "", limit = 30, offset = 0 },
) => {
  const params = [collectorId, limit, offset];

  let whereStatus = "";
  let whereStatusFallback = "";

  if (status) {
    params.push(status);

    whereStatus = `AND ${sqlEffectivePostFlow("cp")} = UPPER($4::text)`;
    whereStatusFallback = `AND ${sqlFlowFromStatusOnly("cp")} = UPPER($4::text)`;
  }

  const sql = (extraWhere, hiddenFilter = "") => `
      SELECT
        cp.*,

        owner.full_name AS owner_full_name,

        owner.avatar_url AS owner_avatar_url,

        owner.phone AS owner_phone

      FROM collection_posts cp

      JOIN users owner
        ON owner.id = cp.user_id

      WHERE
        cp.collector_id = $1::uuid
        ${hiddenFilter}
        ${extraWhere}

      ORDER BY cp.updated_at DESC

      LIMIT $2 OFFSET $3
    `;

  try {
    const result = await pool.query(
      sql(whereStatus, "AND cp.collector_hidden_at IS NULL"),
      params,
    );
    return result.rows;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    try {
      const result = await pool.query(
        sql(whereStatus, ""),
        params,
      );
      return result.rows;
    } catch (err2) {
      if (err2?.code !== "42703") throw err2;
      const result = await pool.query(sql(whereStatusFallback, ""), params);
      return result.rows;
    }
  }
};

const getCollectorSummary = async (collectorId) => {
  const buildSql = (effExpr, hiddenFilter = "") => `
      SELECT

        COUNT(*) FILTER (
          WHERE collector_id = $1::uuid
            ${hiddenFilter}
        ) AS total_assigned,

        COUNT(*) FILTER (
          WHERE collector_id = $1::uuid
            AND ${effExpr} = 'COMPLETED'
            ${hiddenFilter}
        ) AS total_completed,

        COUNT(*) FILTER (
          WHERE collector_id = $1::uuid
            AND ${effExpr} = 'COLLECTING'
            ${hiddenFilter}
        ) AS collecting

      FROM collection_posts
    `;

  let result;
  try {
    result = await pool.query(
      buildSql(sqlEffectivePostFlow(null), "AND collector_hidden_at IS NULL"),
      [collectorId],
    );
  } catch (err) {
    if (err?.code !== "42703") throw err;
    try {
      result = await pool.query(buildSql(sqlEffectivePostFlow(null)), [
        collectorId,
      ]);
    } catch (err2) {
      if (err2?.code !== "42703") throw err2;
      try {
        result = await pool.query(
          buildSql(sqlFlowFromStatusOnly(null), "AND collector_hidden_at IS NULL"),
          [collectorId],
        );
      } catch (err3) {
        if (err3?.code !== "42703") throw err3;
        result = await pool.query(buildSql(sqlFlowFromStatusOnly(null)), [
          collectorId,
        ]);
      }
    }
  }

  const row = result.rows[0] || {};

  return {
    totalAssigned: Number(row.total_assigned || 0),

    totalCompleted: Number(row.total_completed || 0),

    collecting: Number(row.collecting || 0),

    ratingCount: 0,
  };
};
module.exports = {
  createPost,
  getAllPosts,
  getPostById,
  getMyPosts,
  sharePost,
  toggleLikePost,
  createComment,
  getComments,
  approvePost,
  rejectPost,
  deletePost,
  getAllPostsForAdmin,
  getNearbyPosts,
  findPostById,
  createOffer,
  getOfferById,
  listOffersForPostOwner,
  updatePostStatus,
  updateOfferStatus,
  rejectOtherOffersForPost,
  cancelPendingOffersForPost,
  listAssignedForCollector,
  listTransactionsForAdmin,
  markCollectorCompleted,
  confirmCompletedByOwner,
  listOwnerTransactions,
  listCollectorHistory,
  getCollectorSummary,
  hideFromOwnerHistory,
  hideFromCollectorHistory,
};
