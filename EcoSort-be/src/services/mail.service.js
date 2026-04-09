const nodemailer = require("nodemailer");

const sendOTPEmail = async (to, otp) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `"EcoSort" <${process.env.EMAIL_USER}>`,
      to,
      subject: "Mã OTP xác thực EcoSort",
      html: `
        <div style="font-family: Arial; text-align: center;">
          <h2>🔐Xác thực tài khoản EcoSort</h2>
          <p>Mã OTP của bạn là:</p>
          <h1 style="color: #2ED17B;">${otp}</h1>
          <p>OTP có hiệu lực trong 5 phút</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    console.log("Gửi OTP thành công:", otp);
  } catch (error) {
    console.error("Lỗi gửi mail:", error.message);
    throw new Error("Không thể gửi email");
  }
};

module.exports = { sendOTPEmail };