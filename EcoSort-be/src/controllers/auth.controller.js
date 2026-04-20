const crypto = require("crypto");
const authService = require("../services/auth.service");
const verifyModel = require("../models/verify.model");
const { sendOTPEmail } = require("../services/mail.service");

const register = async (req, res) => {
  try {
    const { full_name, email, phone, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ message: "Thiếu dữ liệu" });
    }
    const user = await authService.register({
      full_name,
      email,
      phone,
      password,
    });

    res.status(201).json({
      message: "Đăng ký thành công, vui lòng nhập OTP",
      email,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const { user, token } = await authService.login(email, password);

    res.json({
      message: "Login success",
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const verifyOTP = async (req, res) => {
  try {
    const result = await authService.verifyOTP(req.body);

    res.json({
      message: "Xác thực thành công",
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const resendOTP = async (req, res) => {
  try {
    await authService.resendOTP(req.body);

    res.json({
      message: "Đã gửi lại OTP",
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = req.user;
    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = {
  register,
  login,
  verifyOTP,
  resendOTP,
  getProfile,
};
