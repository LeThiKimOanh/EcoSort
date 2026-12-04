const subscriptionService = require("../services/collector_subscription.service");

function respondError(res, error) {
  res.status(error.status || 400).json({ message: error.message });
}

exports.getMySubscription = async (req, res) => {
  try {
    const subscription = await subscriptionService.getMySubscription(req.user.id);
    res.json({ subscription });
  } catch (error) {
    respondError(res, error);
  }
};

exports.createPaymentIntent = async (req, res) => {
  try {
    const intent = await subscriptionService.createPaymentIntent(req.user.id);
    res.status(201).json(intent);
  } catch (error) {
    respondError(res, error);
  }
};

exports.submitPayment = async (req, res) => {
  try {
    const paymentId = Number.parseInt(req.params.paymentId, 10);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({ message: "Mã thanh toán không hợp lệ." });
    }
    const bankTransactionId =
      typeof req.body?.bankTransactionId === "string"
        ? req.body.bankTransactionId.trim()
        : "";
    const receiptUrl =
      typeof req.body?.receiptUrl === "string" ? req.body.receiptUrl.trim() : "";
    if (receiptUrl && !/^https:\/\//i.test(receiptUrl)) {
      return res.status(400).json({ message: "Ảnh biên lai không hợp lệ." });
    }
    const payment = await subscriptionService.submitPayment(req.user.id, paymentId, {
      bankTransactionId,
      receiptUrl,
    });
    res.status(201).json({ payment, message: "Đã gửi xác nhận thanh toán." });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Bạn đã có yêu cầu thanh toán đang chờ Admin xác nhận.",
      });
    }
    respondError(res, error);
  }
};
