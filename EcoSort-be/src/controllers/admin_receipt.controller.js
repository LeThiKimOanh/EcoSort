const transactionModel = require("../models/collection_transaction.model");

const money = (value) => Number(value);

const mapLine = (line) => ({
  id: line.id,
  materialName: line.material_name,
  unit: line.unit,
  weight: Number(line.weight),
  weightKg: Number(line.weight_kg),
  unitPriceVnd: money(line.unit_price_vnd),
  minPriceVnd: line.min_price_vnd == null ? null : money(line.min_price_vnd),
  maxPriceVnd: line.max_price_vnd == null ? null : money(line.max_price_vnd),
  lineAmount: money(line.line_amount),
});

const isDate = (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);

exports.listReceipts = async (req, res) => {
  try {
    const from = String(req.query.from || "").trim();
    const to = String(req.query.to || "").trim();
    if (!isDate(from) || !isDate(to)) {
      return res.status(400).json({ message: "Ngày lọc không hợp lệ." });
    }
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const found = await transactionModel.listForAdmin({
      from,
      to,
      collector: String(req.query.collector || "").trim(),
      resident: String(req.query.resident || "").trim(),
      q: String(req.query.q || "").trim(),
      limit,
      offset,
    });
    return res.json({
      success: true,
      total: found.total,
      limit,
      offset,
      items: found.rows.map((row) => ({
        id: row.id,
        postId: row.post_id,
        completedAt: row.completed_at,
        collectorName: row.collector_name,
        collectorPhone: row.collector_phone,
        residentName: row.resident_name,
        residentPhone: row.resident_phone,
        address: row.address,
        paymentMethod: row.payment_method,
        totalAmount: money(row.total_amount),
        materialSummary: row.material_summary || "",
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getReceipt = async (req, res) => {
  try {
    const found = await transactionModel.findForAdmin(req.params.id);
    if (!found) {
      return res.status(404).json({ message: "Không tìm thấy biên lai." });
    }
    const { transaction, lines, photos } = found;
    return res.json({
      success: true,
      data: {
        id: transaction.id,
        postId: transaction.post_id,
        completedAt: transaction.completed_at,
        paymentMethod: transaction.payment_method,
        totalAmount: money(transaction.total_amount),
        address: transaction.address,
        collectorName: transaction.collector_name,
        collectorPhone: transaction.collector_phone,
        residentName: transaction.resident_name,
        residentPhone: transaction.resident_phone,
        lines: lines.map(mapLine),
        photos: photos.map((photo) => ({
          id: photo.id,
          kind: photo.kind,
          imageUrl: photo.image_url,
        })),
      },
    });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(400).json({ message: "Mã biên lai không hợp lệ." });
    }
    return res.status(500).json({ message: error.message });
  }
};
