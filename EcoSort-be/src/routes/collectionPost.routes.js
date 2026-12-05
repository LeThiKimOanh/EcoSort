const express = require("express");

const router = express.Router();

const collectionPostController = require("../controllers/collectionPost.controller");
const upload = require("../middleware/upload");

const { authRequired, authOptional } = require("../middleware/auth.middleware");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const {
  requireActiveCollectorSubscription,
  requireActiveCollectorSubscriptionIfCollector,
} = require("../middleware/collector_subscription.middleware");

router.post("/", authRequired, collectionPostController.createPost);
router.get("/me", authRequired, collectionPostController.getMyPosts);

router.get(
  "/nearby",
  authRequired,
  requireActiveCollectorSubscriptionIfCollector,
  collectionPostController.getNearbyPosts,
);
router.get(
  "/map",
  authRequired,
  requireActiveCollectorSubscriptionIfCollector,
  collectionPostController.getMapPosts,
);
router.get(
  "/collector/assigned",
  authRequired,
  collectionPostController.getCollectorAssignedPosts,
);
router.get(
  "/collector/history",
  authRequired,
  collectionPostController.getCollectorHistory,
);
router.get(
  "/collector/summary",
  authRequired,
  collectionPostController.getCollectorSummary,
);
router.get(
  "/collector/offers",
  authRequired,
  collectionPostController.listMyOffers,
);
router.delete(
  "/collector/offers/:offerId",
  authRequired,
  collectionPostController.deleteMyOffer,
);
router.post(
  "/collector/offers/:offerId/cancel",
  authRequired,
  collectionPostController.cancelMyPendingOffer,
);
router.get(
  "/me/transactions",
  authRequired,
  collectionPostController.getOwnerTransactions,
);
router.delete(
  "/me/transactions/:id",
  authRequired,
  collectionPostController.hideOwnerTransaction,
);
router.delete(
  "/me/history/:id",
  authRequired,
  collectionPostController.purgeFromPostHistory,
);
router.delete(
  "/collector/history/:id",
  authRequired,
  collectionPostController.hideCollectorHistoryItem,
);

router.post(
  "/:id/offers",
  authRequired,
  requireActiveCollectorSubscription,
  collectionPostController.createOffer,
);
router.get(
  "/:id/offers",
  authRequired,
  collectionPostController.getOffersForMyPost,
);
router.get(
  "/offers/:offerId",
  authRequired,
  collectionPostController.getOfferDetailForOwner,
);
router.post(
  "/offers/:offerId/accept",
  authRequired,
  collectionPostController.acceptOffer,
);
router.post(
  "/offers/:offerId/reject",
  authRequired,
  collectionPostController.rejectOffer,
);

router.post(
  "/:id/collector-location",
  authRequired,
  collectionPostController.shareCollectorLocation,
);
const uploadProof = (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    console.error("PROOF UPLOAD ERROR:", err?.message || err);
    return res.status(400).json({
      message:
        "Không tải được ảnh minh chứng. Hãy chụp hoặc chọn lại ảnh rồi bấm Đã giao dịch.",
    });
  });
};

router.post(
  "/:id/collector-complete",
  authRequired,
  uploadProof,
  collectionPostController.collectorCompletePost,
);
router.get(
  "/:id/receipt",
  authRequired,
  collectionPostController.getCollectionReceipt,
);
router.post(
  "/:id/rating",
  authRequired,
  collectionPostController.createCollectionRating,
);
router.get(
  "/collectors/:collectorId/rating",
  authRequired,
  collectionPostController.getCollectorRatingSummary,
);
router.post(
  "/:id/collector-cancel",
  authRequired,
  collectionPostController.collectorCancelTransaction,
);

router.post(
  "/:id/confirm-complete",
  authRequired,
  collectionPostController.ownerConfirmCompleted,
);
router.patch(
  "/:id/owner-contact",
  authRequired,
  collectionPostController.updateOwnerContact,
);
router.post("/:id/cancel", authRequired, collectionPostController.cancelMyPost);
router.post("/:id/like", authRequired, collectionPostController.likePost);
router.post("/:id/comment", authRequired, collectionPostController.commentPost);
router.delete(
  "/:id/comments/:commentId",
  authRequired,
  collectionPostController.deleteComment,
);
router.get("/:id/comments", collectionPostController.getComments);
router.patch("/:id", authRequired, collectionPostController.updateMyPost);
router.post(
  "/:id/soft-delete",
  authRequired,
  collectionPostController.softDeleteMyPost,
);
router.post("/:id/restore", authRequired, collectionPostController.restoreMyPost);
router.post("/:id/share", authRequired, collectionPostController.sharePost);
router.get("/", authOptional, collectionPostController.getAllPosts);
router.get("/:id", authOptional, collectionPostController.getPostById);

module.exports = router;
