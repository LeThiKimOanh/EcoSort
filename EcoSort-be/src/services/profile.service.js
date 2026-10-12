const userModel = require("../models/user.model");
const contactChangeModel = require("../models/contact_change.model");
const notificationModel = require("../models/notification.model");
const { sendContactChangeOTPEmail } = require("./mail.service");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+84|84|0)[0-9]{9,10}$/;

const normalizePhone = (p) => p.replace(/\s/g, "");

const mapUserToProfile = (row, publicBaseUrl) => {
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
      /* giữ nguyên */
    }
  }
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    district: row.district,
    address: row.address,
    avatarUrl,
    role: row.role || "user",
    collectorStatus: row.collector_status || "none",
    collectorRejectionReason: row.collector_rejection_reason || null,
  };
};

const getProfile = async (userId, publicBaseUrl) => {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");
  return mapUserToProfile(user, publicBaseUrl);
};

const normStr = (v) => (v == null || v === "" ? "" : String(v).trim());

const updateBasicProfile = async (userId, body, publicBaseUrl) => {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");

  const fieldsToWrite = {};
  if (body.fullName !== undefined && normStr(body.fullName) !== normStr(user.full_name)) {
    fieldsToWrite.full_name = normStr(body.fullName);
  }
  if (
    body.dateOfBirth !== undefined &&
    normStr(body.dateOfBirth) !== normStr(user.date_of_birth)
  ) {
    fieldsToWrite.date_of_birth = normStr(body.dateOfBirth);
  }
  if (body.district !== undefined && normStr(body.district) !== normStr(user.district)) {
    fieldsToWrite.district = normStr(body.district);
  }
  if (body.address !== undefined && normStr(body.address) !== normStr(user.address)) {
    fieldsToWrite.address = normStr(body.address);
  }

  if (Object.keys(fieldsToWrite).length === 0) {
    return mapUserToProfile(user, publicBaseUrl);
  }

  const updated = await userModel.updateProfileFields(userId, fieldsToWrite);

  await notificationModel.createNotification({
    user_id: userId,
    type: "profile_updated",
    title: "Cập nhật hồ sơ",
    body: "Thông tin cá nhân của bạn đã được cập nhật.",
    metadata: { fields: Object.keys(fieldsToWrite) },
  });

  return mapUserToProfile(updated, publicBaseUrl);
};

const requestEmailChange = async (userId, newEmail) => {
  if (!newEmail || !EMAIL_RE.test(newEmail)) {
    throw new Error("Email mới không hợp lệ");
  }
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");
  if (user.email === newEmail) {
    throw new Error("Email mới trùng với email hiện tại");
  }
  const exists = await userModel.findUserByEmail(newEmail);
  if (exists) throw new Error("Email này đã được sử dụng bởi tài khoản khác");

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expired = new Date(Date.now() + 10 * 60 * 1000);

  await contactChangeModel.upsertPendingChange(userId, "email", newEmail, otp, expired);

  await sendContactChangeOTPEmail(newEmail, otp, {
    subject: "Xác nhận đổi email EcoSort",
    heading: "🔐 Xác nhận đổi email",
    detail: `Nhập mã sau để xác nhận email mới cho tài khoản EcoSort.`,
  });

  return { message: "Đã gửi mã OTP tới email mới", expiresInMinutes: 10 };
};

const requestPhoneChange = async (userId, newPhoneRaw) => {
  const newPhone = normalizePhone(newPhoneRaw || "");
  if (!newPhone || !PHONE_RE.test(newPhone)) {
    throw new Error("Số điện thoại không hợp lệ");
  }
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");
  if (user.phone && normalizePhone(user.phone) === newPhone) {
    throw new Error("Số mới trùng với số hiện tại");
  }
  const existing = await userModel.findUserByPhone(newPhone);
  if (existing && existing.id !== userId) {
    throw new Error("Số điện thoại đã được dùng bởi tài khoản khác");
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expired = new Date(Date.now() + 10 * 60 * 1000);

  await contactChangeModel.upsertPendingChange(userId, "phone", newPhone, otp, expired);

  // OTP đổi SĐT: gửi SMS tới số mới khi tích hợp nhà cung cấp (TODO). Hiện gửi mã qua email đăng ký để xác nhận.
  await sendContactChangeOTPEmail(user.email, otp, {
    subject: "Mã xác nhận đổi số điện thoại EcoSort",
    heading: "📱 Xác nhận đổi số điện thoại",
    detail: `Bạn đang đổi sang số ${newPhone}. Nhập mã sau trong ứng dụng.`,
  });

  return { message: "Đã gửi mã xác nhận", expiresInMinutes: 10 };
};

const verifyContactChange = async (userId, changeType, otp, publicBaseUrl) => {
  if (!["email", "phone"].includes(changeType)) {
    throw new Error("Loại xác nhận không hợp lệ");
  }
  if (!otp) throw new Error("Thiếu mã OTP");

  const pending = await contactChangeModel.findPending(userId, changeType);
  if (!pending) throw new Error("Không có yêu cầu đổi thông tin. Vui lòng gửi lại mã.");

  if (pending.otp_code !== String(otp).trim()) {
    throw new Error("Mã OTP không đúng");
  }
  if (new Date() > new Date(pending.expired_at)) {
    throw new Error("Mã OTP đã hết hạn");
  }

  let updated;
  if (changeType === "email") {
    const dup = await userModel.findUserByEmail(pending.new_value);
    if (dup && dup.id !== userId) throw new Error("Email đã được sử dụng");
    updated = await userModel.updateEmail(userId, pending.new_value);
    await notificationModel.createNotification({
      user_id: userId,
      type: "email_changed",
      title: "Đổi email thành công",
      body: `Email đăng nhập đã được đổi thành ${pending.new_value}.`,
      metadata: {},
    });
  } else {
    const dup = await userModel.findUserByPhone(pending.new_value);
    if (dup && dup.id !== userId) throw new Error("Số điện thoại đã được sử dụng");
    updated = await userModel.updatePhone(userId, pending.new_value);
    await notificationModel.createNotification({
      user_id: userId,
      type: "phone_changed",
      title: "Đổi số điện thoại thành công",
      body: `Số điện thoại đã được cập nhật thành ${pending.new_value}.`,
      metadata: {},
    });
  }

  await contactChangeModel.deletePending(userId, changeType);

  return mapUserToProfile(updated, publicBaseUrl);
};

const updateAvatar = async (userId, relativePath, publicBaseUrl) => {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");

  const nextPath = relativePath == null ? "" : String(relativePath);
  const curPath = user.avatar_url == null ? "" : String(user.avatar_url);
  if (curPath === nextPath) {
    return mapUserToProfile(user, publicBaseUrl);
  }

  const updated = await userModel.updateAvatarUrl(userId, relativePath);
  await notificationModel.createNotification({
    user_id: userId,
    type: "avatar_updated",
    title: "Ảnh đại diện đã cập nhật",
    body: "Ảnh đại diện của bạn đã được thay đổi.",
    metadata: {},
  });
  return mapUserToProfile(updated, publicBaseUrl);
};

module.exports = {
  mapUserToProfile,
  getProfile,
  updateBasicProfile,
  requestEmailChange,
  requestPhoneChange,
  verifyContactChange,
  updateAvatar,
  EMAIL_RE,
  PHONE_RE,
};
