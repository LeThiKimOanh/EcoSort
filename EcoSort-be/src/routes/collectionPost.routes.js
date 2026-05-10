const express = require("express");

const router = express.Router();

const collectionPostController = require("../controllers/collectionPost.controller");

const { authRequired } = require("../middleware/auth.middleware");
const { adminJwtRequired } = require("../middleware/admin.middleware");

router.post("/", authRequired, collectionPostController.createPost);
router.get("/me", authRequired, collectionPostController.getMyPosts);
router.get("/nearby", authRequired, collectionPostController.getNearbyPosts);
router.post("/:id/like", authRequired, collectionPostController.likePost);
router.post("/:id/comment", authRequired, collectionPostController.commentPost);
router.get("/:id/comments", collectionPostController.getComments);
router.post("/:id/share", authRequired, collectionPostController.sharePost);
router.get("/", collectionPostController.getAllPosts);
router.get("/:id", collectionPostController.getPostById);

module.exports = router;
