const fs = require("fs");
const path = require("path");
const multer = require("multer");

const adminAuthService = require("../services/admin_auth.service");

const publicBaseUrlForReq = (req) => {
  const fromEnv = (process.env.PUBLIC_BASE_URL || "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  const host =
    req.headers["x-forwarded-host"]?.split(",")[0]?.trim() || req.headers.host;
  if (host) {
    let proto = req.headers["x-forwarded-proto"]?.split(",")[0]?.trim();
    if (!proto) proto = req.secure ? "https" : "http";
    return `${proto}://${host}`.replace(/\/$/, "");
  }

  return `http://127.0.0.1:${process.env.PORT || 3000}`.replace(/\/$/, "");
};

const register = async (req, res) => {
  try {
    const out = await adminAuthService.register(req.body || {});
    res.status(201).json(out);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const out = await adminAuthService.verifyRegistration(req.body || {});
    res.json(out);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

const resendOtp = async (req, res) => {
  try {
    const { email } = req.body || {};
    const out = await adminAuthService.resendOtp(email);
    res.json(out);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const pub = publicBaseUrlForReq(req);
    const result = await adminAuthService.login(email, password);
    const fresh = await adminAuthService.getMe(result.admin.id, pub);
    res.json({
      message: "Đăng nhập quản trị thành công",
      token: result.token,
      admin: fresh,
    });
  } catch (e) {
    if (e?.code === "42P01") {
      return res.status(500).json({
        message:
          "Thiếu bảng quản trị trong database. Vui lòng chạy Database/schema_admins.sql rồi thử lại.",
      });
    }

    const message = e?.message || "Đăng nhập quản trị thất bại";
    const authErrorHints = [
      "Email không hợp lệ",
      "Nhập mật khẩu",
      "Email hoặc mật khẩu không đúng",
      "Tài khoản chưa xác thực email",
    ];
    const isAuthError = authErrorHints.some((hint) => message.includes(hint));

    return res.status(isAuthError ? 401 : 500).json({ message });
  }
};

const getMe = async (req, res) => {
  try {
    const admin = await adminAuthService.getMe(
      req.adminRow.id,
      publicBaseUrlForReq(req),
    );
    res.json(admin);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

const patchMe = async (req, res) => {
  try {
    await adminAuthService.updateMe(req.adminRow.id, req.body || {});
    const admin = await adminAuthService.getMe(
      req.adminRow.id,
      publicBaseUrlForReq(req),
    );
    res.json(admin);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

const adminAvatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, "../../uploads/admin_avatars");
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "") || ".jpg";
    cb(null, `admin_${req.adminRow.id}_${Date.now()}${ext}`);
  },
});

const adminAvatarUpload = multer({
  storage: adminAvatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return cb(new Error("Chỉ chấp nhận file ảnh"));
    }
    cb(null, true);
  },
});

const handleAvatarUpload = (req, res, next) => {
  adminAvatarUpload.single("avatar")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Lỗi tải file" });
    }
    next();
  });
};

const postAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Thiếu file ảnh (field name: avatar)" });
    }
    const relative = `/uploads/admin_avatars/${req.file.filename}`;
    const admin = await adminAuthService.updateAvatar(
      req.adminRow.id,
      relative,
      publicBaseUrlForReq(req),
    );
    res.json(admin);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  getMe,
  patchMe,
  handleAvatarUpload,
  postAvatar,
};
