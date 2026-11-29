const express = require("express");

const multer = require("multer");

const router = express.Router();

const uploadController = require("../controllers/upload.controller");
const { authRequired } = require("../middleware/auth.middleware");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
});

router.post(
  "/image",
  authRequired,
  upload.single("image"),
  uploadController.uploadImage,
);

module.exports = router;
