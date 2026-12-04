const { randomBytes } = require("crypto");
const pool = require("../config/db");
const subscriptionModel = require("../models/collector_subscription.model");

const MONTHLY_PRICE = 29000;

function getBankConfig(paymentCode, amount = MONTHLY_PRICE) {
  const config = {
    bankName: (process.env.BANK_NAME || "").trim(),
    bankCode: (process.env.BANK_CODE || "").trim(),
    accountNumber: (process.env.ACCOUNT_NUMBER || "").trim(),
    accountHolder: (process.env.ACCOUNT_HOLDER || "").trim(),
    bankQrUrl: "",
  };
  if (!config.bankName || !config.accountNumber || !config.accountHolder) {
    const error = new Error("Thông tin tài khoản ngân hàng chưa được cấu hình.");
    error.status = 503;
    throw error;
  }
  const values = {
    bank_code: encodeURIComponent(config.bankCode),
    account_number: encodeURIComponent(config.accountNumber),
    account_holder: encodeURIComponent(config.accountHolder),
    amount: String(amount),
    reference: encodeURIComponent(paymentCode),
  };
  const qrTemplate = (process.env.BANK_QR_URL || "").trim();
  if (qrTemplate) {
    config.bankQrUrl = qrTemplate.replace(
      /\{(bank_code|account_number|account_holder|amount|reference)\}/g,
      (_match, key) => values[key],
    );
  } else if (config.bankCode) {
    config.bankQrUrl =
      `https://img.vietqr.io/image/${values.bank_code}-${values.account_number}-compact2.png` +
      `?amount=${values.amount}&addInfo=${values.reference}&accountName=${values.account_holder}`;
  }
  return config;
}

function mapPayment(row) {
  return {
    id: Number(row.id),
    paymentCode: row.payment_code,
    amount: Number(row.amount),
    amountReceived:
      row.amount_received == null ? null : Number(row.amount_received),
    status: row.status,
    bankTransactionId: row.bank_transaction_id,
    receiptUrl: row.receipt_url,
    submittedAt: row.submitted_at,
    confirmedAt: row.confirmed_at,
    confirmedBy: row.confirmed_by,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
  };
}

async function getMySubscription(userId) {
  const subscription = await subscriptionModel.getByUserId(userId);
  if (!subscription) {
    const error = new Error("Tài khoản chưa được kích hoạt gói Collector.");
    error.status = 404;
    throw error;
  }
  const isExpired =
    subscription.status !== "CANCELLED" &&
    new Date(subscription.ends_at).getTime() <= Date.now();
  const status = isExpired ? "EXPIRED" : subscription.status;
  const [payments, pendingResult] = await Promise.all([
    subscriptionModel.listPaymentsByUserId(userId),
    pool.query(
      `SELECT id FROM collector_payments
       WHERE user_id = $1 AND status = 'PENDING_CONFIRMATION' LIMIT 1`,
      [userId],
    ),
  ]);
  const remainingDays = Math.max(
    0,
    Math.ceil((new Date(subscription.ends_at).getTime() - Date.now()) / 86400000),
  );
  return {
    packageName: "Collector",
    status,
    startsAt: subscription.starts_at,
    endsAt: subscription.ends_at,
    remainingDays,
    renewalPrice: MONTHLY_PRICE,
    canRenew: remainingDays <= 3 && status !== "CANCELLED",
    hasPendingPayment: pendingResult.rows.length > 0,
    payments: payments.map(mapPayment),
  };
}

async function getAdminSubscription(userId) {
  const result = await pool.query(
    `SELECT user_id, status, starts_at, ends_at, updated_at
     FROM collector_subscriptions WHERE user_id = $1`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) return { subscription: null, adjustments: [] };
  const history = await pool.query(
    `SELECT id, adjusted_by, reason, old_starts_at, old_ends_at,
            new_starts_at, new_ends_at, adjusted_at
     FROM collector_subscription_adjustment_logs
     WHERE user_id = $1
     ORDER BY adjusted_at DESC
     LIMIT 50`,
    [userId],
  );
  const expired =
    row.status !== "CANCELLED" &&
    new Date(row.ends_at).getTime() <= Date.now();
  return {
    subscription: {
      userId: row.user_id,
      status: expired ? "EXPIRED" : row.status,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      updatedAt: row.updated_at,
    },
    adjustments: history.rows.map((item) => ({
      id: Number(item.id),
      adjustedBy: item.adjusted_by,
      reason: item.reason,
      oldStartsAt: item.old_starts_at,
      oldEndsAt: item.old_ends_at,
      newStartsAt: item.new_starts_at,
      newEndsAt: item.new_ends_at,
      adjustedAt: item.adjusted_at,
    })),
  };
}

async function adjustSubscriptionDates(
  userId,
  { startsAt, endsAt, reason },
  adjustedBy,
) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const adjustmentReason = typeof reason === "string" ? reason.trim() : "";
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    const error = new Error("Ngày bắt đầu hoặc ngày kết thúc không hợp lệ.");
    error.status = 400;
    throw error;
  }
  if (end <= start) {
    const error = new Error("Ngày kết thúc phải sau ngày bắt đầu.");
    error.status = 400;
    throw error;
  }
  if (adjustmentReason.length < 5) {
    const error = new Error("Lý do điều chỉnh là bắt buộc (ít nhất 5 ký tự).");
    error.status = 400;
    throw error;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const currentResult = await client.query(
      `SELECT status, starts_at, ends_at
       FROM collector_subscriptions
       WHERE user_id = $1
       FOR UPDATE`,
      [userId],
    );
    const current = currentResult.rows[0];
    if (!current) {
      const error = new Error("Collector chưa có gói dịch vụ để điều chỉnh.");
      error.status = 404;
      throw error;
    }
    await client.query(
      `UPDATE collector_subscriptions
       SET starts_at = $2::timestamptz,
           ends_at = $3::timestamptz,
           status = CASE
             WHEN status = 'CANCELLED' THEN 'CANCELLED'
             WHEN $3::timestamptz <= NOW() THEN 'EXPIRED'
             WHEN status = 'TRIAL' THEN 'TRIAL'
             ELSE 'ACTIVE'
           END,
           reminder_sent_at = NULL,
           updated_at = NOW()
       WHERE user_id = $1`,
      [userId, start.toISOString(), end.toISOString()],
    );
    await client.query(
      `INSERT INTO collector_subscription_adjustment_logs
         (user_id, adjusted_by, reason, old_starts_at, old_ends_at,
          new_starts_at, new_ends_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userId,
        adjustedBy,
        adjustmentReason,
        current.starts_at,
        current.ends_at,
        start.toISOString(),
        end.toISOString(),
      ],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getAdminSubscription(userId);
}

async function createPaymentIntent(userId) {
  const summary = await getMySubscription(userId);
  if (!summary.canRenew) {
    const error = new Error("Bạn có thể gia hạn trong 3 ngày cuối của gói.");
    error.status = 409;
    throw error;
  }
  if (summary.hasPendingPayment) {
    const error = new Error("Bạn đã có yêu cầu thanh toán đang chờ xác nhận.");
    error.status = 409;
    throw error;
  }

  await pool.query(
    `UPDATE collector_payments
     SET status = 'REJECTED', rejection_reason = 'Yêu cầu thanh toán đã hết hạn.',
         updated_at = NOW()
     WHERE user_id = $1 AND status = 'CREATED'
       AND created_at < NOW() - INTERVAL '1 day'`,
    [userId],
  );
  const existingIntent = await pool.query(
    `SELECT id, payment_code, amount, status, created_at
     FROM collector_payments
     WHERE user_id = $1 AND status = 'CREATED'
       AND created_at >= NOW() - INTERVAL '1 day'
     ORDER BY created_at DESC LIMIT 1`,
    [userId],
  );
  if (existingIntent.rows[0]) {
    const intent = existingIntent.rows[0];
    return {
      payment: mapPayment(intent),
      bank: getBankConfig(intent.payment_code, intent.amount),
    };
  }
  const paymentCode = `ECO-COL-${randomBytes(6).toString("hex").toUpperCase()}`;
  const result = await pool.query(
    `INSERT INTO collector_payments (user_id, payment_code, amount)
     VALUES ($1, $2, $3)
     RETURNING id, payment_code, amount, status, created_at`,
    [userId, paymentCode, MONTHLY_PRICE],
  );
  return {
    payment: mapPayment(result.rows[0]),
    bank: getBankConfig(paymentCode),
  };
}

async function submitPayment(userId, paymentId, { bankTransactionId, receiptUrl }) {
  const result = await pool.query(
    `WITH updated AS (
       UPDATE collector_payments
       SET status = 'PENDING_CONFIRMATION',
           bank_transaction_id = $3,
           receipt_url = $4,
           submitted_at = NOW(),
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2 AND status = 'CREATED'
         AND created_at >= NOW() - INTERVAL '1 day'
       RETURNING id, user_id, payment_code, amount, status, submitted_at
     ), notified AS (
       INSERT INTO notifications (user_id, type, title, body, metadata)
       SELECT user_id, 'collector_payment_submitted',
              'Đã gửi xác nhận chuyển khoản',
              'Yêu cầu ' || payment_code || ' đang chờ Admin xác nhận.',
              jsonb_build_object('paymentCode', payment_code)
       FROM updated
       RETURNING id
     )
     SELECT updated.* FROM updated`,
    [paymentId, userId, bankTransactionId || null, receiptUrl || null],
  );
  if (!result.rows[0]) {
    const error = new Error("Yêu cầu thanh toán không còn hợp lệ.");
    error.status = 404;
    throw error;
  }
  return mapPayment(result.rows[0]);
}

async function listPayments(status) {
  const values = [];
  let where = "";
  if (status && status !== "ALL") {
    values.push(status);
    where = "WHERE p.status = $1";
  }
  const result = await pool.query(
    `SELECT p.*, u.full_name, u.phone,
            cs.starts_at AS subscription_starts_at,
            cs.ends_at AS subscription_ends_at
     FROM collector_payments p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN collector_subscriptions cs ON cs.user_id = p.user_id
     ${where}
     ORDER BY p.created_at DESC
     LIMIT 500`,
    values,
  );
  return result.rows.map((row) => ({
    ...mapPayment(row),
    collectorName: row.full_name,
    phone: row.phone,
    packageName: "Collector",
    subscriptionStartsAt: row.subscription_starts_at,
    subscriptionEndsAt: row.subscription_ends_at,
  }));
}

async function listTrialSubscriptions() {
  const result = await pool.query(
    `SELECT cs.user_id, u.full_name, u.phone,
            CASE
              WHEN cs.status = 'EXPIRED' OR cs.ends_at <= NOW() THEN 'EXPIRED'
              ELSE cs.status
            END AS status,
            cs.starts_at, cs.ends_at,
            GREATEST(
              0,
              CEIL(EXTRACT(EPOCH FROM (cs.ends_at - NOW())) / 86400)
            )::int AS remaining_days
     FROM collector_subscriptions cs
     JOIN users u ON u.id = cs.user_id
     WHERE u.collector_status = 'approved'
       AND u.role = 'collector'
       AND cs.status IN ('TRIAL', 'EXPIRED')
       AND NOT EXISTS (
         SELECT 1 FROM collector_payments p WHERE p.user_id = cs.user_id
       )
     ORDER BY cs.starts_at DESC
     LIMIT 1000`,
  );
  return result.rows.map((row) => ({
    userId: row.user_id,
    fullName: row.full_name,
    phone: row.phone,
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    remainingDays: Number(row.remaining_days),
  }));
}

async function confirmPayment(paymentId, amountReceived, adminLabel) {
  if (!Number.isInteger(amountReceived) || amountReceived !== MONTHLY_PRICE) {
    const error = new Error(`Số tiền thực nhận phải là ${MONTHLY_PRICE} VNĐ.`);
    error.status = 400;
    throw error;
  }
  const client = await pool.connect();
  let updatedPayment;
  try {
    await client.query("BEGIN");
    const paymentResult = await client.query(
      `SELECT * FROM collector_payments WHERE id = $1 FOR UPDATE`,
      [paymentId],
    );
    const payment = paymentResult.rows[0];
    if (!payment) {
      const error = new Error("Không tìm thấy thanh toán.");
      error.status = 404;
      throw error;
    }
    if (payment.status !== "PENDING_CONFIRMATION") {
      const error = new Error("Thanh toán đã được xử lý trước đó.");
      error.status = 409;
      throw error;
    }
    const subscriptionResult = await client.query(
      `SELECT * FROM collector_subscriptions WHERE user_id = $1 FOR UPDATE`,
      [payment.user_id],
    );
    if (!subscriptionResult.rows[0]) {
      const error = new Error("Không tìm thấy gói Collector để gia hạn.");
      error.status = 409;
      throw error;
    }
    const updateResult = await client.query(
      `UPDATE collector_payments
       SET status = 'PAID', amount_received = $2, confirmed_at = NOW(),
           confirmed_by = $3, updated_at = NOW()
       WHERE id = $1 AND status = 'PENDING_CONFIRMATION'
       RETURNING *`,
      [paymentId, amountReceived, adminLabel],
    );
    if (!updateResult.rows[0]) {
      const error = new Error("Thanh toán đã được xử lý trước đó.");
      error.status = 409;
      throw error;
    }
    await client.query(
      `UPDATE collector_subscriptions
       SET starts_at = CASE WHEN ends_at > NOW() THEN starts_at ELSE NOW() END,
           ends_at = GREATEST(ends_at, NOW()) + INTERVAL '1 month',
           status = 'ACTIVE', reminder_sent_at = NULL, updated_at = NOW()
       WHERE user_id = $1`,
      [payment.user_id],
    );
    await client.query(
      `INSERT INTO notifications (user_id, type, title, body, metadata)
       VALUES ($1, 'collector_payment_confirmed',
               'Thanh toán gói Collector thành công',
               'Gói dịch vụ của bạn đã được gia hạn thêm một tháng.',
               jsonb_build_object('paymentCode', $2::text))`,
      [payment.user_id, payment.payment_code],
    );
    await client.query("COMMIT");
    updatedPayment = updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return mapPayment(updatedPayment);
}

async function rejectPayment(paymentId, reason, adminLabel) {
  const rejectionReason = typeof reason === "string" ? reason.trim() : "";
  if (rejectionReason.length < 5) {
    const error = new Error("Vui lòng nhập lý do từ chối (ít nhất 5 ký tự).");
    error.status = 400;
    throw error;
  }
  const client = await pool.connect();
  let payment;
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE collector_payments
       SET status = 'REJECTED', rejection_reason = $2,
           confirmed_by = $3, confirmed_at = NOW(), updated_at = NOW()
       WHERE id = $1 AND status = 'PENDING_CONFIRMATION'
       RETURNING *`,
      [paymentId, rejectionReason, adminLabel],
    );
    payment = result.rows[0];
    if (!payment) {
      const error = new Error("Thanh toán không tồn tại hoặc đã được xử lý.");
      error.status = 409;
      throw error;
    }
    await client.query(
      `INSERT INTO notifications (user_id, type, title, body, metadata)
       VALUES ($1, 'collector_payment_rejected',
               'Thanh toán gói Collector bị từ chối', $2,
               jsonb_build_object('paymentCode', $3::text, 'reason', $4::text))`,
      [
        payment.user_id,
        `${rejectionReason} Vui lòng kiểm tra thông tin chuyển khoản và gửi xác nhận mới.`,
        payment.payment_code,
        rejectionReason,
      ],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return mapPayment(payment);
}

async function processSubscriptionReminders() {
  const expired = await pool.query(
    `WITH changed AS (
       UPDATE collector_subscriptions
       SET status = 'EXPIRED', updated_at = NOW()
       WHERE status IN ('TRIAL', 'ACTIVE') AND ends_at <= NOW()
       RETURNING user_id
     )
     INSERT INTO notifications (user_id, type, title, body, metadata)
     SELECT user_id, 'collector_subscription_expired',
            'Gói dịch vụ đã hết hạn',
            'Gói Collector đã hết hạn. Bạn có thể gia hạn trong mục Quản lý gói dịch vụ.',
            jsonb_build_object('action', 'view_collector_subscription')
     FROM changed
     RETURNING user_id`,
  );
  const reminders = await pool.query(
    `WITH changed AS (
       UPDATE collector_subscriptions
       SET reminder_sent_at = NOW(), updated_at = NOW()
       WHERE status IN ('TRIAL', 'ACTIVE')
         AND ends_at > NOW() AND ends_at <= NOW() + INTERVAL '3 days'
         AND reminder_sent_at IS NULL
       RETURNING user_id, ends_at
     )
     INSERT INTO notifications (user_id, type, title, body, metadata)
     SELECT user_id, 'collector_subscription_expiring',
            'Sắp hết hạn gói dịch vụ',
            'Gói Collector sẽ hết hạn trong 3 ngày. Bạn có thể gia hạn trong mục Quản lý gói dịch vụ.',
            jsonb_build_object('action', 'view_collector_subscription', 'endsAt', ends_at)
     FROM changed
     RETURNING user_id`,
  );
  return { expired: expired.rowCount, reminders: reminders.rowCount };
}

module.exports = {
  getBankConfig,
  getMySubscription,
  getAdminSubscription,
  adjustSubscriptionDates,
  createPaymentIntent,
  submitPayment,
  listPayments,
  listTrialSubscriptions,
  confirmPayment,
  rejectPayment,
  processSubscriptionReminders,
  MONTHLY_PRICE,
};
