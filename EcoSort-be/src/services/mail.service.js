const nodemailer = require("nodemailer");

const getMailCredentials = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  const passRaw = (process.env.EMAIL_PASS || "").trim();
  const pass = passRaw.replace(/\s/g, "");
  if (!user || !pass) {
    throw new Error(
      "Chưa cấu hình gửi email: đặt EMAIL_USER và EMAIL_PASS (mật khẩu ứng dụng Gmail) trong EcoSort-be/.env, rồi khởi động lại server.",
    );
  }
  return { user, pass };
};

const buildMailTransport = () => {
  const { user, pass } = getMailCredentials();
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return { transporter, user };
};

const sendOTPEmail = async (to, otp) => {
  try {
    const { transporter, user } = buildMailTransport();

    await transporter.sendMail({
      from: `"EcoSort" <${user}>`,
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
    });

    console.log("Gửi OTP thành công:", otp);
  } catch (error) {
    if (error.message && error.message.includes("Chưa cấu hình gửi email")) {
      throw error;
    }
    console.error("Lỗi gửi mail:", error.message);
    console.error("FULL ERROR:", error);
    throw error;
    ("Không thể gửi email xác nhận. Hãy kiểm tra lại EMAIL_USER và EMAIL_PASS (mật khẩu ứng dụng Gmail) trong .env của EcoSort-be, rồi khởi động lại server.");
  }
};

const sendContactChangeOTPEmail = async (
  to,
  otp,
  { subject, heading, detail },
) => {
  try {
    const { transporter, user } = buildMailTransport();

    await transporter.sendMail({
      from: `"EcoSort" <${user}>`,
      to,
      subject: subject || "Mã xác nhận thay đổi thông tin EcoSort",
      html: `
        <div style="font-family: Arial; text-align: center;">
          <h2>${heading}</h2>
          <p>${detail}</p>
          <h1 style="color: #2ED17B;">${otp}</h1>
          <p>Mã có hiệu lực trong 10 phút</p>
        </div>
      `,
    });
    console.log("Gửi OTP đổi liên hệ thành công tới:", to);
  } catch (error) {
    if (error.message && error.message.includes("Chưa cấu hình gửi email")) {
      throw error;
    }
    console.error("Lỗi gửi mail:", error.message);
    throw new Error(
      "Không thể gửi email xác nhận đổi thông tin. Hãy kiểm tra lại cấu hình Gmail trong .env của EcoSort-be (EMAIL_USER, EMAIL_PASS), rồi khởi động lại server.",
    );
  }
};

const sendAdminPanelOTPEmail = async (to, otp) => {
  try {
    const { transporter, user } = buildMailTransport();
    await transporter.sendMail({
      from: `"EcoSort Admin" <${user}>`,
      to,
      subject: "Mã OTP xác thực tài khoản quản trị EcoSort",
      html: `
        <div style="font-family: Arial; text-align: center;">
          <h2>Xác thực đăng ký quản trị</h2>
          <p>Mã OTP của bạn là:</p>
          <h1 style="color: #0a704f;">${otp}</h1>
          <p>Có hiệu lực trong 5 phút.</p>
          <p style="font-size:12px;color:#64748b;">Nếu không phải bạn, bỏ qua email này.</p>
        </div>
      `,
    });
  } catch (error) {
    if (error.message && error.message.includes("Chưa cấu hình gửi email")) {
      throw error;
    }
    console.error("Lỗi gửi mail admin OTP:", error.message);
    throw new Error(
      "Không thể gửi email xác thực. Kiểm tra EMAIL_USER và EMAIL_PASS trong .env của EcoSort-be.",
    );
  }
};

module.exports = {
  sendOTPEmail,
  sendContactChangeOTPEmail,
  sendAdminPanelOTPEmail,
};
