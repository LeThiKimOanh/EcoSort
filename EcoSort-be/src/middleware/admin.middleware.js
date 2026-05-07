const jwt = require("jsonwebtoken");
const adminModel = require("../models/admin.model");

/**
 * Bearer JWT chứa { adminId, typ: 'admin' } — tài khoản bảng `admins`.
 * Gán req.adminRow là hàng PostgreSQL snake_case.
 */
const adminJwtRequired = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Yêu cầu đăng nhập quản trị" });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const adminId = payload.adminId;
    const isAdminJwt =
      (payload.typ === "admin" || payload.type === "admin") && adminId;

    if (!isAdminJwt) {
      return res.status(403).json({
        message:
          "Đây là phiên của ứng dụng người dùng — hãy đăng nhập quản trị web.",
      });
    }

    const row = await adminModel.findById(adminId);

    if (!row || !row.is_verified) {
      return res.status(403).json({ message: "Tài khoản quản trị không hợp lệ" });
    }

    req.adminRow = row;
    next();
  } catch {
    return res.status(401).json({
      message: "Phiên quản trị không hợp lệ hoặc đã hết hạn",
    });
  }
};

module.exports = { adminJwtRequired };
