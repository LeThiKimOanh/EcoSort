const pool = require("../config/db");

let wasteTypeColumnReady = false;

const ensureWasteTypeTextColumn = async () => {
  if (wasteTypeColumnReady) return;
  await pool.query(
    `ALTER TABLE collection_posts ALTER COLUMN waste_type TYPE text`,
  );
  wasteTypeColumnReady = true;
};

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

const withLiveLocation = (post, viewerId) => {
  if (!post) return post;
  const viewer = viewerId ? String(viewerId) : "";
  const allowed =
    viewer &&
    (String(post.user_id) === viewer || String(post.collector_id || "") === viewer);
  if (allowed) return post;
  const next = { ...post };
  delete next.collector_latitude;
  delete next.collector_longitude;
  delete next.collector_location_at;
  delete next.collector_arrived_at;
  return next;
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
  await ensureWasteTypeTextColumn();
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
  const offerSelect = `, EXISTS (
        SELECT 1 FROM collection_post_offers o
        WHERE o.post_id = cp.id AND o.status = 'pending'
      ) AS has_pending_offer
      ${
        viewerId
          ? `, (
        SELECT o.status FROM collection_post_offers o
        WHERE o.post_id = cp.id AND o.collector_id = $1::uuid
        ORDER BY o.created_at DESC LIMIT 1
      ) AS viewer_offer_status,
      (
        SELECT o.id FROM collection_post_offers o
        WHERE o.post_id = cp.id
          AND o.collector_id = $1::uuid
          AND o.status = 'pending'
        LIMIT 1
      ) AS viewer_offer_id`
          : `, NULL::varchar AS viewer_offer_status, NULL::uuid AS viewer_offer_id`
      }`;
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
        ${offerSelect}

      FROM collection_posts cp
      
      
      JOIN users u
        ON cp.user_id = u.id

      WHERE cp.approval_status = 'APPROVED'
        AND cp.owner_hidden_at IS NULL
        AND cp.deleted_at IS NULL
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
        ${offerSelect}
      FROM collection_posts cp
      JOIN users u
        ON cp.user_id = u.id
      WHERE cp.status IS DISTINCT FROM 'CANCELLED'
        AND cp.owner_hidden_at IS NULL
        AND cp.deleted_at IS NULL
      ORDER BY cp.created_at DESC
    `,
      params,
    );
  }

  return result.rows.map((post) =>
    withLiveLocation(
      {
        ...post,
        is_liked: Boolean(post.is_liked),
        has_pending_offer: Boolean(post.has_pending_offer),
        viewer_offer_status: post.viewer_offer_status || null,
        viewer_offer_id: post.viewer_offer_id || null,
        images: normalizeImages(post.images, post.image_url),
      },
      viewerId,
    ),
  );
};

const getPostById = async (id, viewerId) => {
  const likedSelect = viewerId
    ? `, EXISTS (
        SELECT 1 FROM collection_post_likes l
        WHERE l.post_id = cp.id AND l.user_id = $2::uuid
      ) AS is_liked`
    : `, FALSE AS is_liked`;
  const offerSelect = `, EXISTS (
        SELECT 1 FROM collection_post_offers o
        WHERE o.post_id = cp.id AND o.status = 'pending'
      ) AS has_pending_offer
      ${
        viewerId
          ? `, (
        SELECT o.status FROM collection_post_offers o
        WHERE o.post_id = cp.id AND o.collector_id = $2::uuid
        ORDER BY o.created_at DESC LIMIT 1
      ) AS viewer_offer_status,
      (
        SELECT o.id FROM collection_post_offers o
        WHERE o.post_id = cp.id
          AND o.collector_id = $2::uuid
          AND o.status = 'pending'
        LIMIT 1
      ) AS viewer_offer_id`
          : `, NULL::varchar AS viewer_offer_status, NULL::uuid AS viewer_offer_id`
      }`;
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
          ${offerSelect}

        FROM collection_posts cp

        JOIN users u
          ON cp.user_id = u.id

        WHERE cp.id = $1::uuid
        `,
    params,
  );

  const post = result.rows[0];

  if (!post) return null;

  return withLiveLocation(
    {
      ...post,
      is_liked: Boolean(post.is_liked),
      has_pending_offer: Boolean(post.has_pending_offer),
      viewer_offer_status: post.viewer_offer_status || null,
      viewer_offer_id: post.viewer_offer_id || null,
      images: normalizeImages(post.images, post.image_url),
    },
    viewerId,
  );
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

  if (existing.rows.length > 0) {
    await pool.query(
      `
      DELETE FROM collection_post_likes
      WHERE post_id = $1::uuid
        AND user_id = $2::uuid
      `,
      [postId, userId],
    );
    await pool.query(
      `
      UPDATE collection_posts
      SET likes_count = GREATEST(likes_count - 1, 0)
      WHERE id = $1
      `,
      [postId],
    );
    return { liked: false };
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

const deleteComment = async (postId, commentId, userId) => {
  const removed = await pool.query(
    `
      DELETE FROM collection_post_comments
      WHERE id = $1
        AND post_id = $2::uuid
        AND user_id = $3::uuid
      RETURNING id
    `,
    [commentId, postId, userId],
  );
  if (!removed.rows[0]) return null;
  await pool.query(
    `
      UPDATE collection_posts
      SET comments_count = GREATEST(comments_count - 1, 0)
      WHERE id = $1
    `,
    [postId],
  );
  return removed.rows[0];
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
        EXISTS (
          SELECT 1 FROM collection_post_offers o
          WHERE o.post_id = cp.id AND o.status = 'pending'
        ) AS has_pending_offer,
        (
          SELECT o.status
          FROM collection_post_offers o
          WHERE o.post_id = cp.id
            AND o.collector_id = $3::uuid
            AND o.status = 'pending'
          LIMIT 1
        ) AS viewer_offer_status,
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
        AND cp.deleted_at IS NULL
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
        has_pending_offer: Boolean(post.has_pending_offer),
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
  const existing = await db.query(
    `
      SELECT id, status
      FROM collection_post_offers
      WHERE post_id = $1::uuid AND collector_id = $2::uuid
      FOR UPDATE
    `,
    [postId, collectorId],
  );
  const current = existing.rows[0];
  if (current?.status === "pending") {
    const error = new Error("Bạn đã gửi yêu cầu nhận đơn này và đang chờ người dân xác nhận.");
    error.code = "OFFER_ALREADY_PENDING";
    throw error;
  }
  if (current?.status === "accepted") {
    const error = new Error("Bạn đã được nhận đơn này.");
    error.code = "OFFER_ALREADY_ACCEPTED";
    throw error;
  }
  if (current && (current.status === "rejected" || current.status === "cancelled")) {
    const pending = await db.query(
      `
        SELECT 1
        FROM collection_post_offers
        WHERE post_id = $1::uuid AND status = 'pending'
        LIMIT 1
      `,
      [postId],
    );
    if (pending.rowCount) {
      const error = new Error("Đơn này đã có yêu cầu nhận đang chờ xác nhận");
      error.code = "23505";
      error.constraint = "uq_collection_post_offer_single_pending";
      throw error;
    }
    const reopened = await db.query(
      `
        UPDATE collection_post_offers
        SET status = 'pending', message = $2::text, updated_at = NOW()
        WHERE id = $1::uuid
        RETURNING *
      `,
      [current.id, message || null],
    );
    return reopened.rows[0];
  }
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
               u.phone AS collector_phone,
               ca.vehicle_type AS collector_vehicle_type,
               ca.service_area AS collector_service_area
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        JOIN users u ON u.id = o.collector_id
        LEFT JOIN LATERAL (
          SELECT vehicle_type, service_area
          FROM collector_applications
          WHERE user_id = u.id AND status = 'approved'
          ORDER BY id DESC
          LIMIT 1
        ) ca ON true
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
               u.phone AS collector_phone,
               ca.vehicle_type AS collector_vehicle_type,
               ca.service_area AS collector_service_area
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        JOIN users u ON u.id = o.collector_id
        LEFT JOIN LATERAL (
          SELECT vehicle_type, service_area
          FROM collector_applications
          WHERE user_id = u.id AND status = 'approved'
          ORDER BY id DESC
          LIMIT 1
        ) ca ON true
        WHERE o.id = $1::uuid
        `,
      [offerId],
    );
  }
  return result.rows[0] || null;
};

const listOffersForCollector = async (collectorId) => {
  const sql = (hiddenFilter) => `
      SELECT o.id,
             o.post_id,
             o.status,
             o.message,
             o.created_at,
             o.updated_at,
             cp.title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             cp.address,
             COALESCE(cp.collection_status, cp.status) AS collection_status,
             cp.created_at AS post_created_at,
             cp.updated_at AS post_updated_at,
             owner.full_name AS owner_full_name,
             owner.phone AS owner_phone
      FROM collection_post_offers o
      JOIN collection_posts cp ON cp.id = o.post_id
      JOIN users owner ON owner.id = cp.user_id
      WHERE o.collector_id = $1::uuid
        ${hiddenFilter}
      ORDER BY GREATEST(
        COALESCE(o.updated_at, o.created_at),
        COALESCE(cp.updated_at, cp.created_at)
      ) DESC NULLS LAST
    `;
  try {
    const result = await pool.query(
      sql("AND cp.collector_hidden_at IS NULL"),
      [collectorId],
    );
    return result.rows;
  } catch (err) {
    if (err?.code !== "42703") throw err;
    const result = await pool.query(sql(""), [collectorId]);
    return result.rows;
  }
};

const deleteCollectorOffer = async (offerId, collectorId) => {
  const result = await pool.query(
    `
      DELETE FROM collection_post_offers
      WHERE id = $1::uuid
        AND collector_id = $2::uuid
        AND status IN ('rejected', 'cancelled')
      RETURNING id
      `,
    [offerId, collectorId],
  );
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

const ARRIVAL_METERS = 200;

const distanceMeters = (lat1, lon1, lat2, lon2) => {
  const a1 = Number(lat1);
  const o1 = Number(lon1);
  const a2 = Number(lat2);
  const o2 = Number(lon2);
  if (![a1, o1, a2, o2].every((value) => Number.isFinite(value))) return null;
  if ((a1 === 0 && o1 === 0) || (a2 === 0 && o2 === 0)) return null;
  const earth = 6371000;
  const rad = (value) => (value * Math.PI) / 180;
  const dLat = rad(a2 - a1);
  const dLon = rad(o2 - o1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
};

const updateCollectorLocation = async (postId, collectorId, { latitude, longitude }) => {
  const found = await pool.query(
    `
      SELECT user_id, address, latitude, longitude, collector_arrived_at
      FROM collection_posts
      WHERE id = $1::uuid
        AND collector_id = $2::uuid
        AND COALESCE(collection_status, status) = 'COLLECTING'
    `,
    [postId, collectorId],
  );
  const row = found.rows[0];
  if (!row) return null;
  const distance = distanceMeters(row.latitude, row.longitude, latitude, longitude);
  const justArrived =
    !row.collector_arrived_at && distance != null && distance <= ARRIVAL_METERS;
  const updated = await pool.query(
    `
      UPDATE collection_posts
      SET collector_latitude = $2::numeric,
          collector_longitude = $3::numeric,
          collector_location_at = NOW(),
          collector_arrived_at = CASE
            WHEN $4::boolean THEN NOW()
            ELSE collector_arrived_at
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING collector_latitude, collector_longitude, collector_location_at, collector_arrived_at
    `,
    [postId, latitude, longitude, justArrived],
  );
  return {
    ...(updated.rows[0] || {}),
    user_id: row.user_id,
    address: row.address,
    justArrived,
    distanceMeters: distance,
  };
};

const updateOwnerContact = async (postId, ownerId, { address, contactPhone }) => {
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET address = $3::text,
          contact_phone = $4::text,
          updated_at = NOW()
      WHERE id = $1::uuid
        AND user_id = $2::uuid
      RETURNING *
    `,
    [postId, ownerId, address, contactPhone],
  );
  return result.rows[0] || null;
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
             collector.phone AS collector_phone,
             EXISTS (
               SELECT 1 FROM collection_post_offers o
               WHERE o.post_id = cp.id AND o.status = 'pending'
             ) AS has_pending_offer,
             pending.pending_offer_id,
             pending.pending_collector_id,
             pending.pending_collector_name,
             pending.pending_collector_phone,
             pending.pending_collector_avatar,
             pending.pending_vehicle_type,
             pending.pending_service_area
      FROM collection_posts cp
      LEFT JOIN users collector ON collector.id = cp.collector_id
      LEFT JOIN LATERAL (
        SELECT o.id AS pending_offer_id,
               u.id AS pending_collector_id,
               u.full_name AS pending_collector_name,
               u.phone AS pending_collector_phone,
               u.avatar_url AS pending_collector_avatar,
               ca.vehicle_type AS pending_vehicle_type,
               ca.service_area AS pending_service_area
        FROM collection_post_offers o
        JOIN users u ON u.id = o.collector_id
        LEFT JOIN LATERAL (
          SELECT vehicle_type, service_area
          FROM collector_applications
          WHERE user_id = u.id AND status = 'approved'
          ORDER BY id DESC
          LIMIT 1
        ) ca ON true
        WHERE o.post_id = cp.id AND o.status = 'pending'
        ORDER BY o.created_at DESC
        LIMIT 1
      ) pending ON true
      WHERE cp.user_id = $1::uuid
        AND cp.deleted_at IS NULL
        ${hiddenFilter}
      ORDER BY COALESCE(cp.updated_at, cp.created_at) DESC NULLS LAST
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

const deleteOwnerCancelledPost = async (postId, ownerId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `
        SELECT id
        FROM collection_posts
        WHERE id = $1::uuid
          AND user_id = $2::uuid
          AND (
            COALESCE(collection_status, status) = 'CANCELLED'
            OR deleted_at IS NOT NULL
          )
        FOR UPDATE
      `,
      [postId, ownerId],
    );
    if (!found.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }
    await client.query(`DELETE FROM collection_post_offers WHERE post_id = $1::uuid`, [postId]);
    await client.query(`DELETE FROM collection_post_likes WHERE post_id = $1::uuid`, [postId]);
    await client.query(`DELETE FROM collection_post_comments WHERE post_id = $1::uuid`, [postId]);
    await client.query(
      `DELETE FROM notifications WHERE metadata->>'postId' = $1::text`,
      [postId],
    );
    await client.query(`DELETE FROM collection_posts WHERE id = $1::uuid`, [postId]);
    await client.query("COMMIT");
    return { id: postId };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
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
    ratingAverage: null,
  };
};

const purgeFromPostHistory = async (postId, ownerId) => {
  const found = await pool.query(
    `
      SELECT cp.id,
        COALESCE(cp.collection_status, cp.status) AS flow,
        EXISTS (
          SELECT 1
          FROM collection_post_offers o
          WHERE o.post_id = cp.id
            AND o.status = 'pending'
        ) AS has_request
      FROM collection_posts cp
      WHERE cp.id = $1::uuid
        AND cp.user_id = $2::uuid
    `,
    [postId, ownerId],
  );
  const row = found.rows[0];
  if (!row) return { ok: false, reason: "missing" };
  const flow = String(row.flow || "").toUpperCase();
  if (flow === "COLLECTING" || row.has_request) {
    return { ok: false, reason: "locked" };
  }
  if (flow !== "COMPLETED" && flow !== "CANCELLED") {
    return { ok: false, reason: "not-finished" };
  }
  if (flow === "CANCELLED") {
    const removed = await deleteOwnerCancelledPost(postId, ownerId);
    return removed ? { ok: true } : { ok: false, reason: "missing" };
  }
  await pool.query(
    `
      UPDATE collection_posts
      SET deleted_at = COALESCE(deleted_at, NOW()),
          owner_hidden_at = NOW(),
          updated_at = NOW()
      WHERE id = $1::uuid
        AND user_id = $2::uuid
    `,
    [postId, ownerId],
  );
  return { ok: true };
};

const softDeleteMyPost = async (postId, ownerId) => {
  const found = await pool.query(
    `
      SELECT cp.id,
        COALESCE(cp.collection_status, cp.status) AS flow,
        EXISTS (
          SELECT 1
          FROM collection_post_offers o
          WHERE o.post_id = cp.id
            AND o.status = 'pending'
        ) AS has_request
      FROM collection_posts cp
      WHERE cp.id = $1::uuid
        AND cp.user_id = $2::uuid
        AND cp.deleted_at IS NULL
    `,
    [postId, ownerId],
  );
  const row = found.rows[0];
  if (!row) return { ok: false, reason: "missing" };
  const flow = String(row.flow || "").toUpperCase();
  if (flow === "COLLECTING" || row.has_request) {
    return { ok: false, reason: "locked" };
  }
  await pool.query(
    `
      UPDATE collection_posts
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1::uuid
    `,
    [postId],
  );
  return { ok: true };
};

const restoreMyPost = async (postId, ownerId) => {
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET deleted_at = NULL, updated_at = NOW()
      WHERE id = $1::uuid
        AND user_id = $2::uuid
        AND deleted_at IS NOT NULL
      RETURNING id
    `,
    [postId, ownerId],
  );
  return result.rows[0] || null;
};

const updateMyPost = async (postId, ownerId, data) => {
  await ensureWasteTypeTextColumn();
  const found = await pool.query(
    `
      SELECT id, COALESCE(collection_status, status) AS flow, deleted_at
      FROM collection_posts
      WHERE id = $1::uuid AND user_id = $2::uuid
    `,
    [postId, ownerId],
  );
  const row = found.rows[0];
  if (!row) return { ok: false, reason: "missing" };
  const flow = String(row.flow || "").toUpperCase();
  if (!row.deleted_at && (flow === "COLLECTING" || flow === "COMPLETED" || flow === "CANCELLED")) {
    return { ok: false, reason: "locked" };
  }
  const images = Array.isArray(data.images)
    ? data.images.filter((img) => typeof img === "string" && img.startsWith("http"))
    : [];
  const result = await pool.query(
    `
      UPDATE collection_posts
      SET
        title = $3,
        caption = $4,
        description = $5,
        waste_type = $6,
        quantity_value = $7,
        quantity_unit = $8,
        image_url = $9,
        images = $10,
        address = $11,
        latitude = $12,
        longitude = $13,
        start_date = $14,
        end_date = $15,
        contact_phone = $16,
        updated_at = NOW()
      WHERE id = $1::uuid AND user_id = $2::uuid
      RETURNING id
    `,
    [
      postId,
      ownerId,
      data.title,
      data.caption,
      data.description,
      data.wasteType,
      data.quantityValue,
      data.quantityUnit,
      images[0] || null,
      images.length ? images : null,
      data.address,
      data.latitude,
      data.longitude,
      data.startDate,
      data.endDate,
      data.contactPhone,
    ],
  );
  return result.rows[0] ? { ok: true } : { ok: false, reason: "missing" };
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
  listOffersForCollector,
  deleteCollectorOffer,
  listOffersForPostOwner,
  updateOwnerContact,
  updateCollectorLocation,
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
  deleteOwnerCancelledPost,
  deleteComment,
  softDeleteMyPost,
  purgeFromPostHistory,
  restoreMyPost,
  updateMyPost,
  hideFromCollectorHistory,
};
