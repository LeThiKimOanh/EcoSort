const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const adminModel = require("../models/admin.model");
const adminVerifyModel = require("../models/admin_verification.model");
const { sendAdminPanelOTPEmail } = require("./mail.service");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const norm = (v) => (v == null ? "" : String(v).trim());

function mapAdminRowToPublic(row, publicBaseUrl) {
  if (!row) return null;
  const base = (publicBaseUrl || "").replace(/\/$/, "");
  let avatarUrl = row.avatar_url || "";
  if (avatarUrl && !avatarUrl.startsWith("http")) {
    avatarUrl = `${base}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
  } else if (avatarUrl && base) {
    try {
      const u = new URL(avatarUrl);
      const h = u.hostname.toLowerCase();
      if (h === "127.0.0.1" || h === "localhost" || h === "::1") {
        const b = new URL(base);
        u.protocol = b.protocol;
        u.host = b.host;
        avatarUrl = u.toString();
      }
    } catch {
      /* giữ */
    }
  }
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || "",
    avatarUrl,
    isVerified: row.is_verified,
    createdAt: row.created_at,
  };
}

async function register(body) {
  const full_name = norm(body.fullName);
  const email = norm(body.email).toLowerCase();
  const phone = norm(body.phone);
  const password = body.password;

  if (!full_name || full_name.length < 2) {
    throw new Error("Họ tên quá ngắn");
  }
  if (!EMAIL_RE.test(email)) throw new Error("Email không hợp lệ");
  if (!password || String(password).length < 6) {
    throw new Error("Mật khẩu tối thiểu 6 ký tự");
  }

  const existed = await adminModel.findByEmail(email);
  if (existed) {
    throw new Error("Email đã được đăng ký quản trị");
  }

  const hashed = await bcrypt.hash(String(password), 10);
  const admin = await adminModel.create({
    full_name,
    email,
    phone: phone || null,
    password: hashed,
  });

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expired = new Date(Date.now() + 5 * 60 * 1000);
  await adminVerifyModel.deleteByAdminId(admin.id);
  await adminVerifyModel.create(admin.id, otp, expired);

  await sendAdminPanelOTPEmail(email, otp);

  return { adminId: admin.id, email, message: "Đã gửi OTP đến email." };
}

async function verifyRegistration({ email, otp }) {
  const em = norm(email).toLowerCase();
  const code = norm(otp);
  if (!EMAIL_RE.test(em)) throw new Error("Email không hợp lệ");
  if (!code || code.length !== 6) throw new Error("Mã OTP gồm 6 chữ số");

  const admin = await adminModel.findByEmail(em);
  if (!admin) throw new Error("Không tìm thấy tài khoản");
  if (admin.is_verified) {
    throw new Error("Tài khoản đã được xác thực, hãy đăng nhập");
  }

  const rec = await adminVerifyModel.findLatestByAdminId(admin.id);
  if (!rec || rec.otp_code !== code) {
    throw new Error("OTP không đúng");
  }
  if (new Date() > new Date(rec.expired_at)) {
    throw new Error("OTP đã hết hạn");
  }

  await adminVerifyModel.deleteByAdminId(admin.id);
  await adminModel.setVerified(admin.id);

  return { message: "Xác thực thành công. Bạn có thể đăng nhập." };
}

async function resendOtp(email) {
  const em = norm(email).toLowerCase();
  if (!EMAIL_RE.test(em)) throw new Error("Email không hợp lệ");

  const admin = await adminModel.findByEmail(em);
  if (!admin) throw new Error("Email chưa đăng ký");
  if (admin.is_verified) throw new Error("Tài khoản đã xác thực");

  const last = await adminVerifyModel.findLatestByAdminId(admin.id);
  if (last && Date.now() - new Date(last.created_at).getTime() < 60_000) {
    throw new Error("Vui lòng chờ 60 giây để gửi lại OTP");
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expired = new Date(Date.now() + 5 * 60 * 1000);
  await adminVerifyModel.deleteByAdminId(admin.id);
  await adminVerifyModel.create(admin.id, otp, expired);
  await sendAdminPanelOTPEmail(em, otp);

  return { message: "Đã gửi lại OTP" };
}

function signAdminToken(adminId) {
  return jwt.sign(
    { adminId, typ: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
}

async function login(email, password) {
  const em = norm(email).toLowerCase();
  if (!EMAIL_RE.test(em)) throw new Error("Email không hợp lệ");
  if (!password) throw new Error("Nhập mật khẩu");

  const admin = await adminModel.findByEmail(em);
  if (!admin) throw new Error("Email hoặc mật khẩu không đúng");

  if (!admin.is_verified) {
    throw new Error(
      "Tài khoản chưa xác thực email. Kiểm tra OTP hoặc gửi lại mã.",
    );
  }

  const ok = await bcrypt.compare(String(password), admin.password);
  if (!ok) throw new Error("Email hoặc mật khẩu không đúng");

  const token = signAdminToken(admin.id);
  const row = await adminModel.findById(admin.id);
  return { token, admin: mapAdminRowToPublic(row, "") };
}

async function getMe(adminId, publicBaseUrl) {
  const admin = await adminModel.findById(adminId);
  if (!admin) throw new Error("Không tìm thấy admin");
  return mapAdminRowToPublic(admin, publicBaseUrl);
}

async function updateMe(adminId, body) {
  const full_name = body.fullName !== undefined ? norm(body.fullName) : undefined;
  const phone = body.phone !== undefined ? norm(body.phone) : undefined;

  let email;
  if (body.email !== undefined) {
    email = norm(body.email).toLowerCase();
    if (!email) throw new Error("Email không được để trống");
    if (!EMAIL_RE.test(email)) throw new Error("Email không hợp lệ");
    const existed = await adminModel.findByEmail(email);
    if (existed && String(existed.id) !== String(adminId)) {
      throw new Error("Email đã được dùng bởi tài khoản khác");
    }
  }

  if (full_name !== undefined && full_name.length < 2) {
    throw new Error("Họ tên quá ngắn");
  }

  await adminModel.updateProfile(adminId, { full_name, phone, email });
  return adminModel.findById(adminId);
}

async function updateAvatar(adminId, relativePath, publicBaseUrl) {
  await adminModel.updateAvatarUrl(adminId, relativePath);
  const admin = await adminModel.findById(adminId);
  return mapAdminRowToPublic(admin, publicBaseUrl);
}

module.exports = {
  mapAdminRowToPublic,
  register,
  verifyRegistration,
  resendOtp,
  login,
  signAdminToken,
  getMe,
  updateMe,
  updateAvatar,
};
