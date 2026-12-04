const pool = require("../config/db");
const userModel = require("../models/user.model");
const collectorAppModel = require("../models/collector_application.model");
const notificationModel = require("../models/notification.model");
const revokeModel = require("../models/collector_revoke.model");
const subscriptionModel = require("../models/collector_subscription.model");

const norm = (v) => (typeof v === "string" ? v.trim() : v);

function readServiceGeo(body) {
  const lat = Number(body.serviceLat);
  const lng = Number(body.serviceLng);
  const diameter = Number(body.serviceDiameterKm);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error("Hãy chọn khu vực phục vụ trên bản đồ.");
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error("Hãy chọn khu vực phục vụ trên bản đồ.");
  }
  if (!Number.isFinite(diameter) || diameter <= 0 || diameter > 30) {
    throw new Error("Đường kính khu vực phục vụ không hợp lệ.");
  }
  return {
    service_lat: Math.round(lat * 1e6) / 1e6,
    service_lng: Math.round(lng * 1e6) / 1e6,
    service_diameter_km: Math.round(diameter * 100) / 100,
  };
}

async function submitCollectorRequest(userId, body) {
  const user = await userModel.findUserById(userId);
  if (!user) throw new Error("Không tìm thấy người dùng");
  const status = user.collector_status || "none";
  if (status === "approved") {
    throw new Error("Tài khoản đã là người thu gom được duyệt");
  }
  if (status === "pending") {
    throw new Error("Bạn đã có đơn đang chờ duyệt");
  }

  const vehicle_type = norm(body.vehicleType);
  const service_area = norm(body.serviceArea);
  const notes = norm(body.notes) || "";
  const serviceGeo = readServiceGeo(body);

  let accepted_category_ids = body.acceptedCategoryIds;
  if (!Array.isArray(accepted_category_ids)) {
    throw new Error("acceptedCategoryIds phải là mảng id danh mục");
  }
  accepted_category_ids = accepted_category_ids
    .map((x) => parseInt(String(x), 10))
    .filter((n) => !Number.isNaN(n));

  if (!vehicle_type || vehicle_type.length < 2) {
    throw new Error("Vui lòng nhập phương tiện / cách di chuyển khi thu gom");
  }
  if (!service_area || service_area.length < 5) {
    throw new Error("Vui lòng mô tả khu vực bạn có thể phục vụ (ít nhất 5 ký tự)");
  }
  if (accepted_category_ids.length < 1) {
    throw new Error("Chọn ít nhất một loại rác bạn có thể thu gom");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await collectorAppModel.create(client, {
      user_id: userId,
      vehicle_type,
      service_area,
      service_lat: serviceGeo.service_lat,
      service_lng: serviceGeo.service_lng,
      service_diameter_km: serviceGeo.service_diameter_km,
      accepted_category_ids,
      notes,
    });

    await userModel.updateCollectorState(client, userId, {
      collector_status: "pending",
      collector_rejection_reason: null,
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
    type: "collector_request_submitted",
    title: "Đã gửi đơn đăng ký thu gom",
    body: "Ban quản trị sẽ xem xét trong thời gian sớm nhất.",
    metadata: {},
  });

  return userModel.findUserById(userId);
}

async function getMyLatestApplication(userId) {
  const pending = await collectorAppModel.findPendingByUserId(userId);
  if (pending) {
    return mapRowToDto(pending);
  }
  const result = await pool.query(
    `SELECT * FROM collector_applications
     WHERE user_id = $1
     ORDER BY id DESC LIMIT 1`,
    [userId],
  );
  const row = result.rows[0];
  return row ? mapRowToDto(row) : null;
}

function mapRowToDto(row) {
  return {
    id: row.id,
    status: row.status,
    vehicleType: row.vehicle_type,
    serviceArea: row.service_area,
    serviceLat: row.service_lat,
    serviceLng: row.service_lng,
    serviceDiameterKm: row.service_diameter_km,
    acceptedCategoryIds: row.accepted_category_ids,
    notes: row.notes,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

async function approveApplication(applicationId, reviewedByLabel) {
  const row = await collectorAppModel.findById(applicationId);
  if (!row) throw new Error("Không tìm thấy đơn");
  if (row.status !== "pending") throw new Error("Đơn không còn ở trạng thái chờ duyệt");

  const userId = row.user_id;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const updated = await collectorAppModel.setDecision(
      client,
      applicationId,
      "approved",
      null,
      reviewedByLabel,
    );
    if (!updated) {
      throw new Error("Không cập nhật được đơn (có thể đã được xử lý)");
    }

    const cycleStartedAt = new Date().toISOString();
    await userModel.updateCollectorState(client, userId, {
      collector_status: "approved",
      role: "collector",
      collector_rejection_reason: null,
      revoke_request_locked_until: null,
      collector_cycle_started_at: cycleStartedAt,
    });
    await subscriptionModel.createTrialIfMissing(client, userId);

    // Chu kỳ collector mới: xóa toàn bộ lịch sử yêu cầu hủy tư cách cũ
    try {
      await revokeModel.deleteByUserId(userId, client);
    } catch (err) {
      // 42P01 = undefined_table (chưa chạy migration) -> bỏ qua để không chặn luồng duyệt
      if (err?.code !== "42P01") throw err;
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  await notificationModel.createNotification({
    user_id: userId,
    type: "collector_approved",
    title: "Đơn đăng ký thu gom đã được duyệt",
    body: "Gói Collector miễn phí 1 tháng đã được kích hoạt. Bạn có thể sử dụng các tính năng dành cho người thu gom trên ứng dụng.",
    metadata: { applicationId },
  });

  return collectorAppModel.findById(applicationId);
}

async function rejectApplication(applicationId, reason, reviewedByLabel) {
  const r = norm(reason);
  if (!r || r.length < 5) {
    throw new Error("Vui lòng nhập lý do từ chối (ít nhất 5 ký tự)");
  }

  const row = await collectorAppModel.findById(applicationId);
  if (!row) throw new Error("Không tìm thấy đơn");
  if (row.status !== "pending") throw new Error("Đơn không còn ở trạng thái chờ duyệt");

  const userId = row.user_id;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const updated = await collectorAppModel.setDecision(
      client,
      applicationId,
      "rejected",
      r,
      reviewedByLabel,
    );
    if (!updated) {
      throw new Error("Không cập nhật được đơn");
    }

    await userModel.updateCollectorState(client, userId, {
      collector_status: "rejected",
      role: "user",
      collector_rejection_reason: r,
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
    type: "collector_rejected",
    title: "Đơn đăng ký thu gom chưa được duyệt",
    body: r,
    metadata: { applicationId },
  });

  return collectorAppModel.findById(applicationId);
}

module.exports = {
  submitCollectorRequest,
  getMyLatestApplication,
  approveApplication,
  rejectApplication,
};
