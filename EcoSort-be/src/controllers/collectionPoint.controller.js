const model = require("../models/collectionPoint.model");

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (v) => (v == null ? "" : String(v).trim());

/** Kiểm tra và chuẩn hóa dữ liệu điểm thu gom từ body. Trả về { data } hoặc { error }. */
function parseBody(body = {}) {
  const name = text(body.name);
  const address = text(body.address);
  const pointType = text(body.pointType || "SCRAP_BUYER").toUpperCase();
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);

  if (name.length < 2) return { error: "Tên điểm thu gom quá ngắn" };
  if (!address) return { error: "Vui lòng nhập địa chỉ" };
  if (!model.POINT_TYPES.includes(pointType)) {
    return { error: "Loại điểm không hợp lệ" };
  }
  if (
    body.latitude === "" ||
    body.longitude === "" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return { error: "Tọa độ (vĩ độ/kinh độ) không hợp lệ" };
  }

  const rawTypes = Array.isArray(body.wasteTypes) ? body.wasteTypes : [];
  const wasteTypes = [...new Set(rawTypes.map((t) => text(t).toLowerCase()))];
  if (wasteTypes.some((t) => !model.WASTE_TYPES.includes(t))) {
    return { error: "Loại rác không hợp lệ" };
  }

  return {
    data: {
      name,
      pointType,
      address,
      latitude,
      longitude,
      phone: text(body.phone) || null,
      openingHours: text(body.openingHours) || null,
      wasteTypes,
      description: text(body.description) || null,
      imageUrl: text(body.imageUrl) || null,
      isActive: body.isActive === undefined ? true : !!body.isActive,
    },
  };
}

/** Người dùng đã đăng nhập: điểm thu gom đang hoạt động quanh một vị trí. */
exports.getNearby = async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res
        .status(400)
        .json({ message: "Thiếu hoặc sai tọa độ latitude/longitude" });
    }

    const wasteType = text(req.query.wasteType).toLowerCase() || null;
    if (wasteType && !model.WASTE_TYPES.includes(wasteType)) {
      return res.status(400).json({ message: "Loại rác không hợp lệ" });
    }

    const data = await model.findNearby(latitude, longitude, {
      radiusKm: Number(req.query.radiusKm) || 10,
      wasteType,
    });
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET NEARBY POINTS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

/* ============ ADMIN ============ */

exports.adminList = async (req, res) => {
  try {
    const data = await model.listAll({ keyword: req.query.q });
    res.json({ success: true, data });
  } catch (err) {
    console.error("ADMIN LIST POINTS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.adminCreate = async (req, res) => {
  const { data, error } = parseBody(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const point = await model.create(data);
    res.status(201).json({ success: true, data: point });
  } catch (err) {
    console.error("ADMIN CREATE POINT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.adminUpdate = async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    return res.status(400).json({ message: "ID không hợp lệ" });
  }
  const { data, error } = parseBody(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const point = await model.update(req.params.id, data);
    if (!point) return res.status(404).json({ message: "Không tìm thấy điểm" });
    res.json({ success: true, data: point });
  } catch (err) {
    console.error("ADMIN UPDATE POINT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.adminRemove = async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    return res.status(400).json({ message: "ID không hợp lệ" });
  }
  try {
    const removed = await model.remove(req.params.id);
    if (!removed) {
      return res.status(404).json({ message: "Không tìm thấy điểm" });
    }
    res.json({ success: true });
  } catch (err) {
    console.error("ADMIN DELETE POINT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};
