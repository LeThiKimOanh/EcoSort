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
