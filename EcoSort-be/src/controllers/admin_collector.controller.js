const collectorAppModel = require("../models/collector_application.model");
const collectorService = require("../services/collector.service");

function reviewedByFromReq(req) {
  const row = req.adminRow;
  if (!row) return process.env.ADMIN_REVIEW_LABEL || "admin";
  const mail = row.email != null ? String(row.email).trim() : "";
  const name = row.full_name != null ? String(row.full_name).trim() : "";
  return mail || name || process.env.ADMIN_REVIEW_LABEL || "admin";
}

const listPending = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const items = await collectorAppModel.listPending({ limit, offset });
    const total = await collectorAppModel.countPending();
    res.json({
      items: items.map(mapAdminRow),
      total,
      limit,
      offset,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

function mapAdminRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    district: row.district,
    address: row.address,
    vehicleType: row.vehicle_type,
    serviceArea: row.service_area,
    serviceLat: row.service_lat,
    serviceLng: row.service_lng,
    serviceDiameterKm: row.service_diameter_km,
    acceptedCategoryIds: row.accepted_category_ids,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

const approve = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });
    const updated = await collectorService.approveApplication(
      id,
      reviewedByFromReq(req),
    );
    res.json({ message: "Đã duyệt", application: updated });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const reject = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });
    const reason = req.body?.reason;
    const updated = await collectorService.rejectApplication(
      id,
      reason,
      reviewedByFromReq(req),
    );
    res.json({ message: "Đã từ chối", application: updated });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  listPending,
  approve,
  reject,
};
