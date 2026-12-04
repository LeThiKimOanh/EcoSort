const subscriptionService = require("../services/collector_subscription.service");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getUserId(req, res) {
  const userId = String(req.params.userId || "");
  if (!UUID_PATTERN.test(userId)) {
    res.status(400).json({ message: "ID người thu gom không hợp lệ." });
    return null;
  }
  return userId;
}

function adminLabel(req) {
  const admin = req.adminRow || {};
  return (
    String(admin.email || "").trim() ||
    String(admin.full_name || "").trim() ||
    process.env.ADMIN_REVIEW_LABEL ||
    "admin"
  );
}

exports.listTrials = async (_req, res) => {
  try {
    const trials = await subscriptionService.listTrialSubscriptions();
    res.json({ trials });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

exports.getSubscription = async (req, res) => {
  const userId = getUserId(req, res);
  if (!userId) return;
  try {
    res.json(await subscriptionService.getAdminSubscription(userId));
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

exports.adjustDates = async (req, res) => {
  const userId = getUserId(req, res);
  if (!userId) return;
  try {
    const result = await subscriptionService.adjustSubscriptionDates(
      userId,
      {
        startsAt: req.body?.startsAt,
        endsAt: req.body?.endsAt,
        reason: req.body?.reason,
      },
      adminLabel(req),
    );
    res.json({
      ...result,
      message: "Đã cập nhật thời hạn gói và lưu lịch sử điều chỉnh.",
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};
