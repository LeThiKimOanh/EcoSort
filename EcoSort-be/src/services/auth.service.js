const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const { createUser, findUserByEmail } = require("../models/user.model");
const verifyModel = require("../models/verify.model");
const { sendOTPEmail } = require("./mail.service");

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const register = async (data) => {
  const { full_name, email, phone, password } = data;

  if (!full_name || !email || !password) {
    throw new Error("Thiếu thông tin");
  }

  if (!isValidEmail(email)) {
    throw new Error("Email không hợp lệ");
  }

  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    if (!existingUser.is_verified) {
      await resendOTP({ email });
      return existingUser;
    }
    throw new Error("Email đã tồn tại");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await createUser(full_name, email, phone, hashedPassword);
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expired = new Date(Date.now() + 5 * 60 * 1000);

  await verifyModel.createVerify(user.id, otp, expired);

  try {
    await sendOTPEmail(email, otp);
  } catch (error) {
    throw new Error(
      error.message ||
        "Đã tạo tài khoản nhưng chưa gửi được OTP. Hãy bấm gửi lại OTP.",
    );
  }

  return user;
};

const login = async (email, password) => {
  if (!email) throw new Error("Email không được để trống");

  if (!isValidEmail(email)) {
    throw new Error("Email không hợp lệ");
  }

  const user = await findUserByEmail(email);
  if (!user) {
    throw new Error("Email chưa được đăng ký");
  }

  if (!user.is_verified) {
    throw new Error("Vui lòng xác thực OTP");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Sai mật khẩu");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role || "user" },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN },
  );

  return { user, token };
};

const verifyOTP = async ({ email, otp }) => {
  if (!email) throw new Error("Email không được để trống");

  if (!isValidEmail(email)) {
    throw new Error("Email không hợp lệ");
  }

  if (!otp) throw new Error("OTP không được để trống");

  const user = await findUserByEmail(email);
  if (!user) throw new Error("Email chưa đăng ký");

  const verify = await verifyModel.findVerifyByUserId(user.id);
  if (!verify) throw new Error("Không tìm thấy OTP");

  if (verify.otp_code !== otp) {
    throw new Error("OTP không đúng");
  }

  if (new Date() > verify.expired_at) {
    throw new Error("OTP đã hết hạn");
  }

  await pool.query(`UPDATE users SET is_verified = true WHERE id = $1`, [
    user.id,
  ]);

  await verifyModel.deleteVerify(user.id);

  return true;
};

const resendOTP = async ({ email }) => {
  if (!email) throw new Error("Email không được để trống");

  if (!isValidEmail(email)) {
    throw new Error("Email không hợp lệ");
  }

  const user = await findUserByEmail(email);
  if (!user) throw new Error("Email chưa đăng ký");

  const lastOTP = await verifyModel.findVerifyByUserId(user.id);

  if (lastOTP && Date.now() - new Date(lastOTP.created_at).getTime() < 60000) {
    throw new Error("Vui lòng chờ 60 giây để gửi lại OTP");
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expired = new Date(Date.now() + 5 * 60 * 1000);

  await verifyModel.deleteVerify(user.id);
  await verifyModel.createVerify(user.id, otp, expired);

  await sendOTPEmail(email, otp);

  return true;
};

module.exports = {
  register,
  login,
  verifyOTP,
  resendOTP,
};
