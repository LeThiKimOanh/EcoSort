const pool = require("../config/db");

const getHomeData = async (userId) => {
  /* =========================
       USER
    ========================= */
  const userResult = await pool.query(
    `
        SELECT
          id,
          full_name,
          avatar_url
        FROM users
        WHERE id = $1
        `,
    [userId],
  );

  const user = userResult.rows[0];

  /* =========================
       USER POINTS
    ========================= */
  const pointsResult = await pool.query(
    `
        SELECT
          total_points
        FROM user_points
        WHERE user_id = $1
        `,
    [userId],
  );

  const totalPoints = pointsResult.rows[0]?.total_points || 0;

  /* =========================
       TOTAL SCANS
    ========================= */
  const scanResult = await pool.query(
    `
        SELECT COUNT(*) AS total
        FROM scan_history
        WHERE user_id = $1
        `,
    [userId],
  );

  const totalScans = Number(scanResult.rows[0]?.total || 0);

  /* =========================
       COLLECTION POSTS
    ========================= */
  const postsResult = await pool.query(
    `
        SELECT COUNT(*) AS total
        FROM collection_posts
        WHERE user_id = $1
        `,
    [userId],
  );

  const totalPosts = Number(postsResult.rows[0]?.total || 0);

  /* =========================
       RECENT POSTS
    ========================= */
  const recentPosts = await pool.query(`
        SELECT
          id,
          title,
          image_url,
          created_at
        FROM collection_posts
        ORDER BY created_at DESC
        LIMIT 5
      `);

  /* =========================
       ECO TIPS
    ========================= */
  const ecoTips = [
    {
      id: 1,
      title: "Tái chế chai nhựa giúp giảm ô nhiễm môi trường ♻️",
    },

    {
      id: 2,
      title: "Phân loại rác đúng cách giúp tiết kiệm tài nguyên 🌱",
    },

    {
      id: 3,
      title: "Mang bình nước cá nhân giúp giảm rác nhựa 🧴",
    },
  ];

  /* =========================
       QUICK ACTIONS
    ========================= */
  const actions = [
    {
      id: 1,
      title: "Quét rác",

      icon: "scan",
    },

    {
      id: 2,
      title: "Đăng bài",

      icon: "create",
    },

    {
      id: 3,
      title: "Thu gom",

      icon: "recycle",
    },
  ];

  return {
    user: {
      id: user?.id,

      fullName: user?.full_name,

      avatar: user?.avatar_url,
    },

    stats: {
      points: totalPoints,

      scans: totalScans,

      posts: totalPosts,
    },

    recentPosts: recentPosts.rows,

    tips: ecoTips,

    actions,

    nearbyBins: [],

    guides: [
      {
        id: 1,
        title: "Quét vật thể để phân loại rác",
      },

      {
        id: 2,
        title: "Đăng bài cho người thu gom",
      },
    ],
  };
};

module.exports = {
  getHomeData,
};
