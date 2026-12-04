const subscriptionService = require("../services/collector_subscription.service");

function adminLabel(req) {
  const admin = req.adminRow || {};
  return (
    String(admin.email || "").trim() ||
    String(admin.full_name || "").trim() ||
    process.env.ADMIN_REVIEW_LABEL ||
    "admin"
  );
}

exports.list = async (req, res) => {
  try {
    const status = String(req.query.status || "ALL").toUpperCase();
    const allowed = ["ALL", "CREATED", "PENDING_CONFIRMATION", "PAID", "REJECTED"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Trạng thái thanh toán không hợp lệ." });
    }
    const payments = await subscriptionService.listPayments(status);
    res.json({ payments });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};

exports.confirm = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.paymentId, 10);
    const amountReceived = Number(req.body?.amountReceived);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Mã thanh toán không hợp lệ." });
    }
    const payment = await subscriptionService.confirmPayment(
      id,
      amountReceived,
      adminLabel(req),
    );
    res.json({ payment, message: "Đã xác nhận thanh toán và gia hạn gói." });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};

exports.reject = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.paymentId, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Mã thanh toán không hợp lệ." });
    }
    const payment = await subscriptionService.rejectPayment(
      id,
      req.body?.reason,
      adminLabel(req),
    );
    res.json({ payment, message: "Đã từ chối yêu cầu thanh toán." });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};
