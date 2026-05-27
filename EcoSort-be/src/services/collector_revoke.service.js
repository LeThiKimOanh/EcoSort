const pool = require("../config/db");
const userModel = require("../models/user.model");
const revokeModel = require("../models/collector_revoke.model");
const notificationModel = require("../models/notification.model");

const norm = (v) => (typeof v === "string" ? v.trim() : v ?? "");

/** Cho phép tối đa 3 lần bị từ chối; từ lần thứ 3 trở đi sẽ khóa gửi yêu cầu 24h */
const MAX_REJECTIONS_BEFORE_LOCK = 3;
const LOCK_DURATION_MS = 24 * 60 * 60 * 1000;
const LOCK_MESSAGE =
  "Bạn đã bị khóa quyền gửi yêu cầu do đã gửi quá 3 lần cho phép, quyền gửi yêu cầu sẽ được gửi lại sau 24 giờ";

/** Mốc bắt đầu chu kỳ thu gom hiện tại (ưu tiên cột users, fallback đơn đăng ký) */
async function getCollectorCycleStart(userId) {
  const user = await userModel.findUserById(userId);
  if (!user) return null;

  if (user.collector_cycle_started_at) {
    return user.collector_cycle_started_at;
  }

  const appAt = await getLatestCollectorApprovedAt(userId);
  if (
    appAt &&
    (user.collector_status || "none") === "approved" &&
    user.role === "collector"
  ) {
    try {
      await userModel.updateCollectorState(null, userId, {
        collector_cycle_started_at: appAt,
      });
    } catch (err) {
      if (err?.code !== "42703") throw err;
    }
  }
  return appAt;
}

async function purgeStaleRevokeRequests(userId, cycleStartAt) {
  if (!cycleStartAt) return;
  try {
    await revokeModel.deleteBefore(userId, cycleStartAt);
  } catch (err) {
    if (err?.code !== "42P01") throw err;
  }
}

async function getLatestCollectorApprovedAt(userId) {
  // Chu kỳ thu gom mới bắt đầu khi admin duyệt đơn đăng ký collector gần nhất.
  // Dùng reviewed_at làm mốc, nếu null thì fallback created_at.
  try {
    const result = await pool.query(
      `SELECT reviewed_at, created_at
       FROM collector_applications
       WHERE user_id = $1
         AND UPPER(COALESCE(status::text, '')) = 'APPROVED'
       ORDER BY id DESC
       LIMIT 1`,
      [userId],
    );
    const row = result.rows[0];
    return row ? (row.reviewed_at ?? row.created_at ?? null) : null;
  } catch (err) {
    // 42703 = undefined_column
    if (err?.code !== "42703") throw err;
    const result = await pool.query(
      `SELECT created_at
       FROM collector_applications
       WHERE user_id = $1
         AND UPPER(COALESCE(status::text, '')) = 'APPROVED'
       ORDER BY id DESC
       LIMIT 1`,
      [userId],
    );
    const row = result.rows[0];
    return row ? (row.created_at ?? null) : null;
  }
}

function mapRevokeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    reason: row.reason,
    contactNote: row.contact_note ?? null,
    pendingOrdersConfirm: Boolean(row.pending_orders_confirm),
    additionalInfo: row.additional_info ?? null,
    adminNote: row.admin_note ?? null,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    createdAt: row.created_at ?? null,
  };
}

async function ensureLockState(userId, cycleStartAt) {
  try {
    await userModel.clearRevokeLockIfExpired(userId);
  } catch (err) {
    if (err?.code !== "42703") throw err;
  }

  const user = await userModel.findUserById(userId);
  if (!user) return { user: null, isLocked: false, lockedUntil: null };

  const lockedUntil = user.revoke_request_locked_until ?? null;
  const lockedUntilMs =
    lockedUntil != null ? new Date(lockedUntil).getTime() : null;
  const cycleStartMs =
    cycleStartAt != null ? new Date(cycleStartAt).getTime() : null;

  const isLockedByTime =
    lockedUntilMs != null && lockedUntilMs > Date.now();

  // Nếu khóa do chu kỳ trước để lại mà đã sang chu kỳ mới -> coi như không khóa
  const isLocked =
    isLockedByTime &&
    !(cycleStartMs != null && lockedUntilMs != null && lockedUntilMs <= cycleStartMs);

  return { user, isLocked, lockedUntil };
}

async function assertCanSubmitRevoke(userId, cycleStartAt) {
  const { isLocked } = await ensureLockState(userId, cycleStartAt);
  if (isLocked) {
    throw new Error(LOCK_MESSAGE);
  }
}

async function applyRejectionLockIfNeeded(userId) {
  const cycleStartAt = await getCollectorCycleStart(userId);
  const rejectionCount = await revokeModel.countRejectedByUserIdSince(
    userId,
    cycleStartAt,
  );
  if (rejectionCount < MAX_REJECTIONS_BEFORE_LOCK) {
    return { locked: false, rejectionCount };
  }

  const lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
  try {
    await userModel.setRevokeLockUntil(userId, lockedUntil.toISOString());
  } catch (err) {
    if (err?.code !== "42703") throw err;
  }

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_revoke_locked",
    title: "Quyền gửi yêu cầu bị tạm khóa",
    body: LOCK_MESSAGE,
    metadata: {
      action: "view_revoke_detail",
      lockedUntil: lockedUntil.toISOString(),
      rejectionCount,
    },
  });

  return { locked: true, rejectionCount, lockedUntil };
}

async function submitRevokeRequest(userId, body) {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");

  if ((user.collector_status || "none") !== "approved" || user.role !== "collector") {
    throw new Error("Chỉ tài khoản thu gom đang active mới có thể gửi yêu cầu hủy tư cách");
  }

  const cycleStartAt = await getCollectorCycleStart(userId);
  await assertCanSubmitRevoke(userId, cycleStartAt);

  const pending = await revokeModel.findPendingByUserIdSince(
    userId,
    cycleStartAt,
  );
  if (pending) throw new Error("Bạn đã có yêu cầu hủy tư cách đang chờ xét duyệt");

  const reason = norm(body.reason);
  if (!reason || reason.length < 20) {
    throw new Error("Lý do hủy phải có ít nhất 20 ký tự");
  }

  if (!body.pendingOrdersConfirm) {
    throw new Error("Bạn cần xác nhận rằng không còn đơn thu gom đang dang dở");
  }

  const request = await revokeModel.create({
    user_id: userId,
    reason,
    contact_note: norm(body.contactNote) || null,
    pending_orders_confirm: true,
    additional_info: norm(body.additionalInfo) || null,
  });

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_revoke_submitted",
    title: "Đã gửi yêu cầu hủy tư cách thu gom",
    body: "Ban quản trị sẽ xem xét yêu cầu của bạn trong thời gian sớm nhất.",
    metadata: { revokeRequestId: request.id },
  });

  return mapRevokeRow(request);
}

async function getRevokeStatus(userId) {
  const user = await userModel.findUserById(userId);
  const isActiveCollector =
    user &&
    (user.collector_status || "none") === "approved" &&
    user.role === "collector";

  let cycleStartAt = await getCollectorCycleStart(userId);

  // Collector đang active nhưng không có mốc chu kỳ -> không hiển thị đơn cũ
  if (isActiveCollector && !cycleStartAt) {
    return {
      request: null,
      lock: {
        isLocked: false,
        lockedUntil: null,
        rejectionCount: 0,
        maxRejections: MAX_REJECTIONS_BEFORE_LOCK,
        message: null,
      },
      canResubmit: false,
    };
  }

  if (isActiveCollector && cycleStartAt) {
    await purgeStaleRevokeRequests(userId, cycleStartAt);
  }

  const { isLocked, lockedUntil } = await ensureLockState(
    userId,
    cycleStartAt,
  );
  const rejectionCount = await revokeModel.countRejectedByUserIdSince(
    userId,
    cycleStartAt,
  );
  let latest = await revokeModel.findLatestByUserIdSince(
    userId,
    cycleStartAt,
  );

  // Collector active không thể có đơn đã kết thúc (approved/revoked_by_admin) trong UI hiện tại.
  // Nếu vẫn còn dữ liệu cũ, tự dọn để không hiển thị sai.
  if (
    isActiveCollector &&
    latest &&
    (latest.status === "approved" || latest.status === "revoked_by_admin")
  ) {
    try {
      await revokeModel.deleteByUserId(userId);
    } catch (err) {
      if (err?.code !== "42P01") throw err;
    }
    latest = null;
  }

  const pending = await revokeModel.findPendingByUserIdSince(
    userId,
    cycleStartAt,
  );

  return {
    request: mapRevokeRow(latest),
    lock: {
      isLocked,
      lockedUntil: lockedUntil || null,
      rejectionCount,
      maxRejections: MAX_REJECTIONS_BEFORE_LOCK,
      message: isLocked ? LOCK_MESSAGE : null,
    },
    canResubmit: !isLocked && !pending && latest?.status === "rejected",
  };
}

async function getMyRevokeRequest(userId) {
  return getRevokeStatus(userId);
}

async function assertRevokeRequestActionable(req) {
  if (!req) throw new Error("Không tìm thấy yêu cầu");
  if (req.status === "revoked_by_admin") {
    throw new Error("Đơn này đã được xử lý do admin đã tước tư cách thu gom trực tiếp");
  }
  if (req.status !== "pending") {
    throw new Error("Yêu cầu không còn ở trạng thái chờ");
  }
  if (
    (req.collector_status || "none") !== "approved" ||
    req.role !== "collector"
  ) {
    throw new Error(
      "Không thể xử lý: tài khoản không còn là người thu gom đang active",
    );
  }
}

async function adminApproveRevoke(requestId, reviewedBy) {
  const req = await revokeModel.findById(requestId);
  await assertRevokeRequestActionable(req);

  const userId = req.user_id;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const updated = await revokeModel.setDecision(requestId, {
      status: "approved",
      admin_note: null,
      reviewed_by: reviewedBy,
    });
    if (!updated) throw new Error("Không cập nhật được yêu cầu");

    await userModel.updateCollectorState(client, userId, {
      collector_status: "none",
      role: "user",
      collector_rejection_reason: null,
      revoke_request_locked_until: null,
      collector_cycle_started_at: null,
    });

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_revoke_approved",
    title: "Yêu cầu hủy tư cách thu gom đã được chấp thuận",
    body: "Tài khoản của bạn đã được chuyển về vai trò người dùng thông thường.",
    metadata: {
      action: "view_revoke_detail",
      revokeRequestId: requestId,
    },
  });

  return updated;
}

async function adminRejectRevoke(requestId, adminNote, reviewedBy) {
  const note = norm(adminNote);
  if (!note || note.length < 10) {
    throw new Error("Lý do từ chối phải có ít nhất 10 ký tự");
  }

  const req = await revokeModel.findById(requestId);
  await assertRevokeRequestActionable(req);

  const userId = req.user_id;

  const updated = await revokeModel.setDecision(requestId, {
    status: "rejected",
    admin_note: note,
    reviewed_by: reviewedBy,
  });
  if (!updated) throw new Error("Không cập nhật được yêu cầu");

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_revoke_rejected",
    title: "Yêu cầu hủy tư cách thu gom bị từ chối",
    body: note,
    metadata: {
      action: "view_revoke_detail",
      revokeRequestId: requestId,
      adminNote: note,
    },
  });

  await applyRejectionLockIfNeeded(userId);

  return updated;
}

/** Admin trực tiếp thu hồi tư cách collector (không cần collector gửi đơn) */
async function adminDirectRevoke(userId, { reason, violations, reviewedBy }) {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");

  const r = norm(reason);
  if (!r || r.length < 20) throw new Error("Lý do hủy phải có ít nhất 20 ký tự");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await userModel.updateCollectorState(client, userId, {
      collector_status: "revoked",
      role: "user",
      collector_rejection_reason: r,
      collector_cycle_started_at: null,
      revoke_request_locked_until: null,
    });

    await revokeModel.closePendingAsAdminRevoked(
      userId,
      {
        reviewed_by: reviewedBy,
        admin_note:
          "Admin đã tước tư cách thu gom trực tiếp. Đơn yêu cầu hủy tư cách không còn hiệu lực.",
      },
      client,
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  const violationText =
    Array.isArray(violations) && violations.length
      ? `\n\nVi phạm: ${violations.join("; ")}`
      : "";

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_revoked_by_admin",
    title: "Tư cách thu gom của bạn đã bị thu hồi",
    body: `${r}${violationText}`,
    metadata: {
      action: "view_revoke_decree",
      reason: r,
      violations: violations || [],
      reviewedBy,
      revokedAt: new Date().toISOString(),
    },
  });
}

function mapAdminRevokeItem(row) {
  const isActiveCollector =
    row.collector_status === "approved" && row.role === "collector";
  const canReview = row.status === "pending" && isActiveCollector;
  return {
    ...row,
    canReview,
  };
}

async function listAdminRevokeRequests({ limit = 30, offset = 0 } = {}) {
  await revokeModel.syncStalePendingRequests();
  const [items, total, pendingActionable] = await Promise.all([
    revokeModel.listForAdmin({ limit, offset }),
    revokeModel.countForAdmin(),
    revokeModel.countActionablePending(),
  ]);
  return {
    items: items.map(mapAdminRevokeItem),
    total,
    pendingActionable,
    limit,
    offset,
  };
}

module.exports = {
  submitRevokeRequest,
  getMyRevokeRequest,
  getRevokeStatus,
  adminApproveRevoke,
  adminRejectRevoke,
  adminDirectRevoke,
  LOCK_MESSAGE,
  listAdminRevokeRequests,
};
