const express = require("express");

const router = express.Router();

const collectionPostController = require("../controllers/collectionPost.controller");

const { authRequired } = require("../middleware/auth.middleware");

/* =========================
   CREATE POST
========================= */
router.post("/", authRequired, collectionPostController.createPost);

/* =========================
   GET MY POSTS
========================= */
router.get("/me", authRequired, collectionPostController.getMyPosts);

/* =========================
   COLLECTOR ASSIGNED POSTS
========================= */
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
  "/me/transactions",
  authRequired,
  collectionPostController.getOwnerTransactions,
);

/* =========================
   CREATE OFFER BY COLLECTOR
========================= */
router.post("/:id/offers", authRequired, collectionPostController.createOffer);

/* =========================
   OWNER GET OFFERS OF A POST
========================= */
router.get("/:id/offers", authRequired, collectionPostController.getOffersForMyPost);

/* =========================
   OWNER VIEW OFFER DETAIL
========================= */
router.get(
  "/offers/:offerId",
  authRequired,
  collectionPostController.getOfferDetailForOwner,
);

/* =========================
   OWNER ACCEPT OFFER
========================= */
router.post(
  "/offers/:offerId/accept",
  authRequired,
  collectionPostController.acceptOffer,
);

/* =========================
   COLLECTOR MARK COMPLETED
========================= */
router.post(
  "/:id/collector-complete",
  authRequired,
  collectionPostController.collectorCompletePost,
);

/* =========================
   OWNER CONFIRM COMPLETED
========================= */
router.post(
  "/:id/confirm-complete",
  authRequired,
  collectionPostController.ownerConfirmCompleted,
);

/* =========================
   OWNER CANCEL POST
========================= */
router.post("/:id/cancel", authRequired, collectionPostController.cancelMyPost);

/* =========================
   LIKE / UNLIKE
========================= */
router.post("/:id/like", authRequired, collectionPostController.likePost);

/* =========================
   CREATE COMMENT
========================= */
router.post("/:id/comment", authRequired, collectionPostController.commentPost);

/* =========================
   GET COMMENTS
========================= */
router.get("/:id/comments", collectionPostController.getComments);

/* =========================
   SHARE POST
========================= */
router.post("/:id/share", authRequired, collectionPostController.sharePost);

/* =========================
   GET ALL POSTS
========================= */
router.get("/", collectionPostController.getAllPosts);

/* =========================
   GET POST DETAIL
========================= */
router.get("/:id", collectionPostController.getPostById);

module.exports = router;
