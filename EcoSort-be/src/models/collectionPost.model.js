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
/* =========================
   CREATE POST
========================= */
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

  const result = await pool.query(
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
       approval_status,
       collection_status
      )
      VALUES (
        $1,$2,$3,$4,$5,
        $6,$7,$8,$9,$10,
        $11,$12,$13,$14,$15,
        $16,$17,$18,$19,$20,
        $21,$22,$23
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

  return result.rows[0];
};

/* =========================
   GET ALL POSTS
========================= */
const getAllPosts = async () => {
  const result = await pool.query(`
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

      WHERE cp.approval_status = 'APPROVED'
      ORDER BY cp.created_at DESC
    
    `);

  return result.rows.map((post) => ({
    ...post,

    images: normalizeImages(post.images, post.image_url),
  }));
};

/* =========================
   GET DETAIL
========================= */
const getPostById = async (id) => {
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

        WHERE cp.id = $1
        `,
    [id],
  );

  const post = result.rows[0];

  if (!post) return null;

  return {
    ...post,

    images: normalizeImages(post.images, post.image_url),
  };
};

/* =========================
   GET MY POSTS
========================= */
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

        WHERE cp.user_id = $1

        ORDER BY cp.created_at DESC
        `,
    [userId],
  );

  return result.rows.map((post) => ({
    ...post,

    images: normalizeImages(post.images, post.image_url),
  }));
};

/* =========================
   LIKE POST
========================= */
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

/* =========================
   COMMENT POST
========================= */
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

/* =========================
   SHARE POST
========================= */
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
      WHERE post_id = $1
      AND user_id = $2
      `,
    [postId, userId],
  );

  /* UNLIKE */
  if (existing.rows.length > 0) {
    await pool.query(
      `
      DELETE FROM collection_post_likes
      WHERE post_id = $1
      AND user_id = $2
      `,
      [postId, userId],
    );

    await pool.query(
      `
      UPDATE collection_posts
      SET likes_count =
        GREATEST(
          likes_count - 1,
          0
        )
      WHERE id = $1
      `,
      [postId],
    );

    return {
      liked: false,
    };
  }

  /* LIKE */
  await pool.query(
    `
    INSERT INTO collection_post_likes (
      post_id,
      user_id
    )
    VALUES ($1, $2)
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
      VALUES ($1, $2, $3)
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

      WHERE c.post_id = $1

      ORDER BY c.created_at DESC
      `,
    [postId],
  );

  return result.rows;
};
const approvePost = async (postId) => {
  const result = await pool.query(
    `
    UPDATE collection_posts
    SET approval_status = 'APPROVED'
    WHERE id = $1
    RETURNING *
    `,
    [postId],
  );

  return result.rows[0];
};
const rejectPost = async (postId) => {
  const result = await pool.query(
    `
    UPDATE collection_posts
    SET approval_status = 'REJECTED'
    WHERE id = $1
    RETURNING *
    `,
    [postId],
  );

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
const getNearbyPosts = async (latitude, longitude) => {
  const result = await pool.query(
    `
    SELECT
      cp.*,

      u.full_name,

      (
        6371 *
        acos(
          cos(radians($1))
          *
          cos(radians(cp.latitude))
          *
          cos(
            radians(cp.longitude)
            - radians($2)
          )
          +
          sin(radians($1))
          *
          sin(radians(cp.latitude))
        )
      ) AS distance

    FROM collection_posts cp

    JOIN users u
      ON cp.user_id = u.id

    WHERE
      cp.approval_status = 'APPROVED'

      AND cp.latitude IS NOT NULL

      AND cp.longitude IS NOT NULL

    ORDER BY distance ASC

    LIMIT 20
    `,
    [latitude, longitude],
  );

  return result.rows.map((post) => ({
    ...post,

    images: normalizeImages(post.images, post.image_url),
  }));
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
};
