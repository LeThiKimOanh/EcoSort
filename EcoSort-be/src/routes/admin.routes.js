const express = require("express");
const db = require("../config/db");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const adminCollectorController = require("../controllers/admin_collector.controller");
const adminCollectorPaymentController = require("../controllers/admin_collector_payment.controller");
const adminCollectorSubscriptionController = require("../controllers/admin_collector_subscription.controller");
const adminTransactionController = require("../controllers/admin_transaction.controller");
const adminReceiptController = require("../controllers/admin_receipt.controller");
const adminChatController = require("../controllers/adminChat.controller");
const revokeController = require("../controllers/collector_revoke.controller");
const scrapMaterialController = require("../controllers/scrapMaterial.controller");
const upload = require("../middleware/upload");

const router = express.Router();

router.get(
  "/collector-subscriptions/trials",
  adminJwtRequired,
  adminCollectorSubscriptionController.listTrials,
);
router.get(
  "/collector-payments",
  adminJwtRequired,
  adminCollectorPaymentController.list,
);
router.post(
  "/collector-payments/:paymentId/confirm",
  adminJwtRequired,
  adminCollectorPaymentController.confirm,
);
router.post(
  "/collector-payments/:paymentId/reject",
  adminJwtRequired,
  adminCollectorPaymentController.reject,
);

router.get(
  "/collector-applications",
  adminJwtRequired,
  adminCollectorController.listPending,
);
router.post(
  "/collector-applications/:id/approve",
  adminJwtRequired,
  adminCollectorController.approve,
);
router.post(
  "/collector-applications/:id/reject",
  adminJwtRequired,
  adminCollectorController.reject,
);
router.get(
  "/collection-transactions",
  adminJwtRequired,
  adminTransactionController.listTransactions,
);
router.patch(
  "/collection-transactions/:id/status",
  adminJwtRequired,
  adminTransactionController.updateTransactionStatus,
);
router.get(
  "/collection-receipts",
  adminJwtRequired,
  adminReceiptController.listReceipts,
);
router.get(
  "/collection-receipts/:id",
  adminJwtRequired,
  adminReceiptController.getReceipt,
);
router.get("/chats", adminJwtRequired, adminChatController.listChats);
router.get(
  "/chats/:conversationId/messages",
  adminJwtRequired,
  adminChatController.listMessages,
);
router.get(
  "/chats/:conversationId",
  adminJwtRequired,
  adminChatController.getChatDetail,
);

// Quản lý yêu cầu hủy tư cách (collector tự gửi)
router.get(
  "/collector-revoke-requests",
  adminJwtRequired,
  revokeController.listPending,
);
router.get(
  "/collector-revoke-requests/:id",
  adminJwtRequired,
  revokeController.getDetail,
);
router.post(
  "/collector-revoke-requests/:id/approve",
  adminJwtRequired,
  revokeController.approve,
);
router.post(
  "/collector-revoke-requests/:id/reject",
  adminJwtRequired,
  revokeController.reject,
);

// Danh sách collector hiện tại + revoke trực tiếp
router.get("/collectors", adminJwtRequired, revokeController.listCollectors);
router.get(
  "/collectors/:userId/ratings",
  adminJwtRequired,
  revokeController.listCollectorRatings,
);
router.get(
  "/collectors/:userId/subscription",
  adminJwtRequired,
  adminCollectorSubscriptionController.getSubscription,
);
router.patch(
  "/collectors/:userId/subscription",
  adminJwtRequired,
  adminCollectorSubscriptionController.adjustDates,
);
router.get(
  "/collectors/:userId/ratings",
  adminJwtRequired,
  revokeController.listCollectorRatings,
);
router.post(
  "/collectors/:userId/revoke",
  adminJwtRequired,
  revokeController.directRevoke,
);

// Quản lý danh mục phế liệu tổng thể và liên kết tùy chọn với vật liệu nhận diện AI.
router.get(
  "/scrap-materials/categories",
  adminJwtRequired,
  scrapMaterialController.listWasteCategories,
);
router.get(
  "/scrap-materials",
  adminJwtRequired,
  scrapMaterialController.listMaterials,
);
router.post(
  "/scrap-materials",
  adminJwtRequired,
  upload.single("image"),
  scrapMaterialController.createMaterial,
);
router.put(
  "/scrap-materials/:id",
  adminJwtRequired,
  upload.single("image"),
  scrapMaterialController.updateMaterial,
);
router.delete(
  "/scrap-materials/:id",
  adminJwtRequired,
  scrapMaterialController.deleteMaterial,
);

/* =========================
   ADMIN DASHBOARD
========================= */
router.get("/dashboard", adminJwtRequired, async (req, res) => {
  try {
    // 1. OVERVIEW
    const overviewResult = await db.query(`
      SELECT
        (SELECT COUNT(*)::int
         FROM users) AS total_users,

        (SELECT COUNT(*)::int
         FROM collection_posts) AS total_posts,

        (SELECT COUNT(*)::int
         FROM users
         WHERE LOWER(role) = 'collector'
           AND LOWER(COALESCE(collector_status, '')) = 'approved'
        ) AS active_collectors,

        (SELECT COUNT(*)::int
         FROM collection_posts
         WHERE UPPER(COALESCE(collection_status, '')) = 'COMPLETED'
        ) AS completed_posts
    `);

    const overviewRow = overviewResult.rows[0] || {};

    const totalUsers = Number(overviewRow.total_users || 0);
    const totalPosts = Number(overviewRow.total_posts || 0);
    const activeCollectors = Number(overviewRow.active_collectors || 0);
    const completedPosts = Number(overviewRow.completed_posts || 0);

    const completionRate =
      totalPosts > 0 ? Math.round((completedPosts / totalPosts) * 100) : 0;

    // 2. POST STATISTICS
    // Mỗi bài đăng chỉ thuộc một nhóm thống kê.
    const postStatisticsResult = await db.query(`
      SELECT
        COUNT(*) FILTER (
          WHERE UPPER(COALESCE(collection_status, '')) = 'COMPLETED'
        )::int AS completed,

        COUNT(*) FILTER (
          WHERE UPPER(COALESCE(approval_status, '')) = 'APPROVED'
            AND UPPER(COALESCE(collection_status, '')) <> 'COMPLETED'
        )::int AS approved,

        COUNT(*) FILTER (
          WHERE UPPER(COALESCE(approval_status, '')) = 'PENDING'
        )::int AS pending,

        COUNT(*) FILTER (
          WHERE UPPER(COALESCE(approval_status, '')) = 'REJECTED'
        )::int AS rejected

      FROM collection_posts
    `);

    const postStatistics = postStatisticsResult.rows[0] || {};

    // 3. WASTE STATISTICS
    // Thống kê số bài đăng theo loại phế liệu.
    const wasteStatisticsResult = await db.query(`
      SELECT
        COALESCE(NULLIF(TRIM(waste_type), ''), 'Khác') AS "categoryName",
        COUNT(*)::int AS total
      FROM collection_posts
      GROUP BY COALESCE(NULLIF(TRIM(waste_type), ''), 'Khác')
      ORDER BY total DESC
    `);

    const wasteStatistics = wasteStatisticsResult.rows;

    // 4. RECENT ACTIVITIES
    // Lấy người dùng mới, bài đăng mới và collector mới.
    const recentActivitiesResult = await db.query(`
      SELECT *
      FROM (
        SELECT
          'user' AS type,
          'Người dùng mới đăng ký' AS title,
          COALESCE(full_name, 'Người dùng mới') AS description,
          created_at AS "createdAt"
        FROM users
        WHERE LOWER(COALESCE(role, '')) <> 'collector'

        UNION ALL

        SELECT
          'post' AS type,
          'Bài đăng thu gom mới' AS title,
          COALESCE(title, 'Bài đăng mới') AS description,
          created_at AS "createdAt"
        FROM collection_posts

        UNION ALL

        SELECT
          'collector' AS type,
          'Hồ sơ collector mới' AS title,
          COALESCE(full_name, 'Collector mới') AS description,
          created_at AS "createdAt"
        FROM users
        WHERE LOWER(COALESCE(role, '')) = 'collector'
      ) AS activities
      ORDER BY "createdAt" DESC NULLS LAST
      LIMIT 8
    `);

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalPosts,
          activeCollectors,
          completionRate,
        },

        postStatistics: {
          completed: Number(postStatistics.completed || 0),
          approved: Number(postStatistics.approved || 0),
          pending: Number(postStatistics.pending || 0),
          rejected: Number(postStatistics.rejected || 0),
        },

        wasteStatistics,

        recentActivities: recentActivitiesResult.rows,
      },
    });
  } catch (error) {
    console.error("ADMIN DASHBOARD ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Không thể tải dữ liệu Dashboard",
    });
  }
});

module.exports = router;
