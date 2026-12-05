const pool = require("../config/db");

async function checkActiveSubscription(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT status, ends_at
       FROM collector_subscriptions
       WHERE user_id = $1`,
      [req.user.id],
    );
    const subscription = result.rows[0];
    if (
      !subscription ||
      !["TRIAL", "ACTIVE"].includes(subscription.status) ||
      new Date(subscription.ends_at).getTime() <= Date.now()
    ) {
      return res.status(403).json({
        message: "Gói Collector đã hết hạn. Vui lòng gia hạn để tiếp tục thao tác.",
        code: "COLLECTOR_SUBSCRIPTION_EXPIRED",
      });
    }
    return next();
  } catch (error) {
    console.error("COLLECTOR SUBSCRIPTION CHECK ERROR:", error);
    return res.status(500).json({ message: "Không thể kiểm tra gói Collector." });
  }
}

const requireActiveCollectorSubscription = checkActiveSubscription;

const requireActiveCollectorSubscriptionIfCollector = (req, res, next) => {
  if (req.user?.role !== "collector") return next();
  return checkActiveSubscription(req, res, next);
};

module.exports = {
  requireActiveCollectorSubscription,
  requireActiveCollectorSubscriptionIfCollector,
};
