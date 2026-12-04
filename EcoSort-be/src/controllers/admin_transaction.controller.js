const pool = require("../config/db");
const collectionPostModel = require("../models/collectionPost.model");
const notificationModel = require("../models/notification.model");
const chatModel = require("../models/chat.model");
const { emitConversationsClosed } = require("../socket/chat.socket");

const ALLOWED_STATUSES = new Set([
  "WAITING_COLLECTOR",
  "COLLECTING",
  "COMPLETED",
  "CANCELLED",
]);

const listTransactions = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const status = req.query.status ? String(req.query.status).toUpperCase() : "";

    if (status && !ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }

    const items = await collectionPostModel.listTransactionsForAdmin({
      status: status || "",
      limit,
      offset,
    });

    return res.json({ items, limit, offset });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateTransactionStatus = async (req, res) => {
  const postId = req.params.id;
  const status = String(req.body?.status || "").toUpperCase();
  const reason = req.body?.reason || null;

  if (!ALLOWED_STATUSES.has(status)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existingResult = await client.query(
      `SELECT * FROM collection_posts WHERE id = $1::uuid FOR UPDATE`,
      [postId],
    );
    const existing = existingResult.rows[0];
    if (!existing) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    const params = [postId, status, reason];
    let result;
    try {
      result = await client.query(
        `
      UPDATE collection_posts
      SET collection_status = $2::varchar,
          status = $2::varchar,
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($3::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
        params,
      );
    } catch (err) {
      if (err?.code !== "42703") throw err;
      try {
        result = await client.query(
          `
      UPDATE collection_posts
      SET collection_status = $2::varchar,
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($3::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
          params,
        );
      } catch (err2) {
        if (err2?.code !== "42703") throw err2;
        result = await client.query(
          `
      UPDATE collection_posts
      SET status = $2::varchar,
          cancel_reason = CASE
            WHEN $2::varchar = 'CANCELLED' THEN COALESCE($3::text, cancel_reason)
            ELSE cancel_reason
          END,
          updated_at = NOW()
      WHERE id = $1::uuid
      RETURNING *
      `,
          params,
        );
      }
    }
    const updated = result.rows[0];

    if (status === "CANCELLED") {
      await collectionPostModel.cancelPendingOffersForPost(client, postId);
    }
    const closedConversationIds = ["COMPLETED", "CANCELLED"].includes(status)
      ? await chatModel.closeConversationsForPost(client, postId)
      : [];

    await client.query("COMMIT");
    emitConversationsClosed(
      req.app.get("io"),
      closedConversationIds,
      status.toLowerCase(),
    );

    const statusLabel =
      {
        WAITING_COLLECTOR: "Chờ người thu gom",
        COLLECTING: "Đang thu gom",
        COMPLETED: "Đã hoàn tất",
        CANCELLED: "Đã hủy",
      }[status] || status;
    const orderCode = String(postId || "")
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase();
    await notificationModel.createNotification({
      user_id: updated.user_id,
      type: "admin_transaction_updated",
      title: "Admin đã cập nhật trạng thái đơn",
      body: `Trạng thái mới: ${statusLabel}. Mã đơn ${orderCode}.`,
      metadata: { postId, status, action: "view_owner_transactions" },
    });
    if (updated.collector_id) {
      await notificationModel.createNotification({
        user_id: updated.collector_id,
        type: "admin_transaction_updated",
        title: "Admin đã cập nhật trạng thái đơn",
        body: `Trạng thái mới: ${statusLabel}. Mã đơn ${orderCode}.`,
        metadata: { postId, status, action: "view_assigned_post" },
      });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(400).json({ message: "ID giao dịch không hợp lệ" });
    }
    await client.query("ROLLBACK");
    return res.status(400).json({ message: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  listTransactions,
  updateTransactionStatus,
};
