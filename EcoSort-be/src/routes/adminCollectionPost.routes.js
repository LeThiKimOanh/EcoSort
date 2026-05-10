const express = require("express");
console.log("ADMIN COLLECTION ROUTE LOADED");
const router = express.Router();

const collectionPostController = require("../controllers/collectionPost.controller");

const { adminJwtRequired } = require("../middleware/admin.middleware");
router.get(
  "/all",
  adminJwtRequired,
  collectionPostController.getAllPostsForAdmin,
);

router.put(
  "/:id/approve",
  adminJwtRequired,
  collectionPostController.approvePost,
);

router.put(
  "/:id/reject",
  adminJwtRequired,
  collectionPostController.rejectPost,
);

router.delete("/:id", adminJwtRequired, collectionPostController.deletePost);

module.exports = router;
