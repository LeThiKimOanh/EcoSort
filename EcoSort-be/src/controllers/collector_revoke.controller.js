const revokeService = require("../services/collector_revoke.service");
const revokeModel = require("../models/collector_revoke.model");
const ratingModel = require("../models/collection_rating.model");

function reviewedBy(req) {
  const row = req.adminRow;
  if (!row) return process.env.ADMIN_REVIEW_LABEL || "admin";
  return (row.email || row.full_name || "admin").trim();
}

/* ── COLLECTOR ─────────────────────────────────────────── */

exports.submitRequest = async (req, res) => {
  try {
    const request = await revokeService.submitRevokeRequest(req.user.id, req.body);
    res.status(201).json({ success: true, data: request });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getMyRequest = async (req, res) => {
  try {
    const status = await revokeService.getRevokeStatus(req.user.id);
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── ADMIN ─────────────────────────────────────────────── */

exports.listPending = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const data = await revokeService.listAdminRevokeRequests({ limit, offset });
    res.json({
      success: true,
      items: data.items,
      total: data.total,
      pendingActionable: data.pendingActionable,
      limit: data.limit,
      offset: data.offset,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getDetail = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });
    await revokeModel.syncStalePendingRequests();
    const data = await revokeModel.findById(id);
    if (!data) return res.status(404).json({ message: "Không tìm thấy yêu cầu" });
    const isActiveCollector =
      data.collector_status === "approved" && data.role === "collector";
    const canReview = data.status === "pending" && isActiveCollector;
    res.json({ success: true, data: { ...data, canReview } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.approve = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });
    await revokeService.adminApproveRevoke(id, reviewedBy(req));
    res.json({ success: true, message: "Đã chấp thuận yêu cầu hủy tư cách" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.reject = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });
    const adminNote = req.body?.adminNote || req.body?.reason;
    await revokeService.adminRejectRevoke(id, adminNote, reviewedBy(req));
    res.json({ success: true, message: "Đã từ chối yêu cầu hủy tư cách" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.listCollectorRatings = async (req, res) => {
  try {
    const data = await ratingModel.listRecentForCollector(req.params.userId, 8);
    const items = data.items.map((row) => ({
      stars: Number(row.stars),
      comment: row.comment || "",
      createdAt: row.created_at,
      residentName: row.resident_name || "Người dân",
      orderCode: String(row.post_id || "")
        .replace(/-/g, "")
        .slice(0, 8)
        .toUpperCase(),
    }));
    res.json({
      success: true,
      average: data.average,
      count: data.count,
      items,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.listCollectors = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const search = (req.query.search || "").trim();
    const [items, total] = await Promise.all([
      revokeModel.listActiveCollectors({ limit, offset, search }),
      revokeModel.countActiveCollectors(search),
    ]);
    res.json({ success: true, items, total, limit, offset });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.directRevoke = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (!userId) return res.status(400).json({ message: "userId không hợp lệ" });
    const { reason, violations } = req.body;
    await revokeService.adminDirectRevoke(userId, {
      reason,
      violations,
      reviewedBy: reviewedBy(req),
    });
    res.json({ success: true, message: "Đã thu hồi tư cách thu gom" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
