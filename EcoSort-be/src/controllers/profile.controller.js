const fs = require("fs");
const path = require("path");
const multer = require("multer");

const profileService = require("../services/profile.service");
const profileModel = require("../models/profile.model");

/** URL gốc để ghép /uploads/... — ưu tiên env; nếu không có thì lấy từ Host của request (đúng trên điện thoại/LAN). */
const publicBaseUrl = (req) => {
  const fromEnv = (process.env.PUBLIC_BASE_URL || "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  const host =
    req?.headers?.["x-forwarded-host"]?.split(",")[0]?.trim() ||
    req?.headers?.host;
  if (host) {
    let proto = req.headers?.["x-forwarded-proto"]?.split(",")[0]?.trim();
    if (!proto) proto = req.secure ? "https" : "http";
    return `${proto}://${host}`.replace(/\/$/, "");
  }

  return `http://127.0.0.1:${process.env.PORT || 3000}`.replace(/\/$/, "");
};

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, "../../uploads/avatars");
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "") || ".jpg";
    cb(null, `user_${req.user.id}_${Date.now()}${ext}`);
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return cb(new Error("Chỉ chấp nhận file ảnh"));
    }
    cb(null, true);
  },
});

const getMe = async (req, res) => {
  try {
    const profile = await profileService.getProfile(
      req.user.id,
      publicBaseUrl(req),
    );
    res.json(profile);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const patchMe = async (req, res) => {
  try {
    const body = req.body || {};
    if (body.email !== undefined || body.phone !== undefined) {
      return res.status(400).json({
        message:
          "Không cập nhật email/số điện thoại trực tiếp. Dùng các API OTP: /api/profile/contact-change/...",
        code: "USE_CONTACT_CHANGE_FLOW",
      });
    }
    const profile = await profileService.updateBasicProfile(
      req.user.id,
      body,
      publicBaseUrl(req),
    );
    res.json(profile);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const postAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Thiếu file ảnh (field name: avatar)" });
    }
    const relative = `/uploads/avatars/${req.file.filename}`;
    const profile = await profileService.updateAvatar(
      req.user.id,
      relative,
      publicBaseUrl(req),
    );
    res.json(profile);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const requestEmailChange = async (req, res) => {
  try {
    const { newEmail } = req.body;
    const result = await profileService.requestEmailChange(
      req.user.id,
      newEmail,
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const requestPhoneChange = async (req, res) => {
  try {
    const { newPhone } = req.body;
    const result = await profileService.requestPhoneChange(
      req.user.id,
      newPhone,
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const verifyContactChange = async (req, res) => {
  try {
    const { changeType, otp } = req.body;
    const profile = await profileService.verifyContactChange(
      req.user.id,
      changeType,
      otp,
      publicBaseUrl(req),
    );
    res.json({ profile, message: "Cập nhật thành công" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const handleAvatarUpload = (req, res, next) => {
  avatarUpload.single("avatar")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Lỗi tải file" });
    }
    next();
  });
};
const getStats = async (req, res) => {
  try {
    const stats = await profileModel.getStats(req.user.id);

    res.json({
      success: true,
      data: stats,
    });
  } catch (err) {
    console.error("GET PROFILE STATS ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
module.exports = {
  getMe,
  patchMe,
  postAvatar,
  requestEmailChange,
  requestPhoneChange,
  verifyContactChange,
  handleAvatarUpload,
  getStats,
};
