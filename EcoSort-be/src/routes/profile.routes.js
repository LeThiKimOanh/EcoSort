const express = require("express");

const { authRequired } = require("../middleware/auth.middleware");

const profileController = require("../controllers/profile.controller");

const router = express.Router();

router.get("/me", authRequired, profileController.getMe);

router.patch("/me", authRequired, profileController.patchMe);
router.get("/stats", authRequired, profileController.getStats);
router.post(
  "/avatar",
  authRequired,
  profileController.handleAvatarUpload,
  profileController.postAvatar,
);

router.post(
  "/contact-change/email/request",
  authRequired,
  profileController.requestEmailChange,
);

router.post(
  "/contact-change/phone/request",
  authRequired,
  profileController.requestPhoneChange,
);

router.post(
  "/contact-change/verify",
  authRequired,
  profileController.verifyContactChange,
);

module.exports = router;
