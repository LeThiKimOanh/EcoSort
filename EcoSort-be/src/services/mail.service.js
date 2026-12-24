const nodemailer = require("nodemailer");

const MAIL_TIMEOUT_MS = 15000;

const getSenderEmail = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  if (!user) {
    throw new Error(
      "Chưa cấu hình EMAIL_USER. Đặt Gmail gửi OTP trong biến môi trường của backend.",
    );
  }
  return user;
};

const getMailCredentials = () => {
  const user = getSenderEmail();
  const passRaw = (process.env.EMAIL_PASS || "").trim();
  const pass = passRaw.replace(/\s/g, "");
  if (!pass) {
    throw new Error(
      "Chưa cấu hình gửi email: đặt EMAIL_USER và EMAIL_PASS (mật khẩu ứng dụng Gmail) trong EcoSort-be/.env, rồi khởi động lại server.",
    );
  }
  return { user, pass };
};

const getBrevoApiKey = () => (process.env.BREVO_API_KEY || "").trim();

const isRenderHost = () => String(process.env.RENDER || "").toLowerCase() === "true";

const withTimeout = (promise, message) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(message)), MAIL_TIMEOUT_MS);
    }),
  ]);

const sendWithBrevo = async ({ to, subject, html, fromName }) => {
  const apiKey = getBrevoApiKey();
  const senderEmail = getSenderEmail();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MAIL_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { name: fromName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(
        `Brevo từ chối gửi email (${response.status}): ${detail.slice(0, 300)}`,
      );
    }
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Gửi email Brevo quá thời gian chờ.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

const buildMailTransport = () => {
  const { user, pass } = getMailCredentials();
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: MAIL_TIMEOUT_MS,
    greetingTimeout: MAIL_TIMEOUT_MS,
    socketTimeout: MAIL_TIMEOUT_MS,
  });
  return { transporter, user };
};

const sendMail = async ({ to, subject, html, fromName }) => {
  if (getBrevoApiKey()) {
    await sendWithBrevo({ to, subject, html, fromName });
    return;
  }

  if (isRenderHost()) {
    throw new Error(
      "Render bản miễn phí chặn gửi Gmail SMTP. Thêm BREVO_API_KEY trên Render, xác thực EMAIL_USER trong Brevo, rồi deploy lại backend.",
    );
  }

  const { transporter, user } = buildMailTransport();
  await withTimeout(
    transporter.sendMail({
      from: `"${fromName}" <${user}>`,
      to,
      subject,
      html,
    }),
    "Gửi email SMTP quá thời gian chờ.",
  );
};

const sendOTPEmail = async (to, otp) => {
  try {
    await sendMail({
      to,
      fromName: "EcoSort",
      subject: "Mã OTP xác thực EcoSort",
      html: `
        <div style="font-family: Arial; text-align: center;">
          <h2>Xác thực tài khoản EcoSort</h2>
          <p>Mã OTP của bạn là:</p>
          <h1 style="color: #2ED17B;">${otp}</h1>
          <p>OTP có hiệu lực trong 5 phút</p>
        </div>
      `,
    });
    console.log("Gửi OTP thành công tới:", to);
  } catch (error) {
    if (
      error.message &&
      (error.message.includes("Chưa cấu hình") ||
        error.message.includes("BREVO_API_KEY"))
    ) {
      throw error;
    }
    console.error("Lỗi gửi mail:", error.message);
    throw new Error(
      "Không thể gửi email xác nhận. Kiểm tra cấu hình gửi mail của backend rồi thử lại.",
    );
  }
};

const sendContactChangeOTPEmail = async (
  to,
  otp,
  { subject, heading, detail },
) => {
  try {
    await sendMail({
      to,
      fromName: "EcoSort",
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
    if (
      error.message &&
      (error.message.includes("Chưa cấu hình") ||
        error.message.includes("BREVO_API_KEY"))
    ) {
      throw error;
    }
    console.error("Lỗi gửi mail:", error.message);
    throw new Error(
      "Không thể gửi email xác nhận đổi thông tin. Kiểm tra cấu hình gửi mail của backend rồi thử lại.",
    );
  }
};

const sendAdminPanelOTPEmail = async (to, otp) => {
  try {
    await sendMail({
      to,
      fromName: "EcoSort Admin",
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
    if (
      error.message &&
      (error.message.includes("Chưa cấu hình") ||
        error.message.includes("BREVO_API_KEY"))
    ) {
      throw error;
    }
    console.error("Lỗi gửi mail admin OTP:", error.message);
    throw new Error(
      "Không thể gửi email xác thực. Kiểm tra cấu hình gửi mail của backend.",
    );
  }
};

module.exports = {
  sendOTPEmail,
  sendContactChangeOTPEmail,
  sendAdminPanelOTPEmail,
};
