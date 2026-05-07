const express = require("express");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const adminAuthController = require("../controllers/admin_auth.controller");

const router = express.Router();

router.post("/register", adminAuthController.register);
router.post("/verify-email", adminAuthController.verifyEmail);
router.post("/resend-otp", adminAuthController.resendOtp);
router.post("/login", adminAuthController.login);

router.get("/me", adminJwtRequired, adminAuthController.getMe);
router.patch("/me", adminJwtRequired, adminAuthController.patchMe);
router.post(
  "/avatar",
  adminJwtRequired,
  adminAuthController.handleAvatarUpload,
  adminAuthController.postAvatar,
);

module.exports = router;
