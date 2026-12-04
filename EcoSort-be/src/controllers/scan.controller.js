const pool = require("../config/db");
const scanModel = require("../models/scan.model");

exports.getHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = req.query.limit;
    const offset = req.query.offset;

    const [rows, total] = await Promise.all([
      scanModel.listHistoryByUserId(userId, { limit, offset }),
      scanModel.countHistoryByUserId(userId),
    ]);

    const data = rows.map((row) => {
      const confidence = Number(row.confidence) || 0;
      return {
        id: row.id,
        imageUrl: row.image_url,
        confidence,
        matchPercentage: Math.round(confidence * 100),
        itemName: row.item_name,
        category: row.category_name,
        categoryDisplayName: row.category_display_name,
        categoryId: row.category_id,
        scrapMaterialId: row.scrap_material_id ?? null,
        wasteItemId: row.waste_item_id,
        type: row.is_recyclable ? "CÓ THỂ TÁI CHẾ" : "KHÔNG THỂ TÁI CHẾ",
        action: row.disposal_instruction || "",
        co2Saved: row.co2_saved || "Chưa cập nhật",
        waterSaved: row.water_saved || "Chưa cập nhật",
        decomposeTime: row.decompose_time || "Chưa cập nhật",
        actionType: row.action_type || null,
        actionStatus: row.action_status || null,
        createdAt: row.created_at,
      };
    });

    res.json({
      success: true,
      total,
      data,
    });
  } catch (err) {
    console.error("SCAN HISTORY ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.deleteHistoryItem = async (req, res) => {
  try {
    const scanId = Number(req.params.id);
    if (!Number.isFinite(scanId)) {
      return res.status(400).json({ message: "ID không hợp lệ" });
    }

    const deleted = await scanModel.deleteByIdForUser(scanId, req.user.id);
    if (!deleted) {
      return res.status(404).json({ message: "Không tìm thấy lịch sử quét" });
    }

    res.json({ success: true, message: "Đã xóa khỏi lịch sử" });
  } catch (err) {
    console.error("DELETE SCAN HISTORY ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.scan = async (req, res) => {
  try {
    const { label, confidence, imageUrl } = req.body;
    console.log("BODY:", req.body);

    if (!label) {
      return res.status(400).json({ message: "Missing label" });
    }

    // map AI -> DB
    const labelMap = {
      glass: "glass",
      metal: "metal_can",
      plastic: "plastic_bottle",
      paper: "paper",
    };

    const mappedLabel = labelMap[label] || label;
    console.log("Mapped label:", mappedLabel);

    const itemResult = await pool.query(
      `SELECT wi.*, sm.id AS scrap_material_id, sm.min_price, sm.max_price, sm.unit AS price_unit
       FROM waste_items wi
       LEFT JOIN scrap_materials sm ON sm.waste_item_id = wi.id AND sm.is_active = TRUE
       WHERE wi.ai_label = $1 LIMIT 1`,
      [mappedLabel],
    );

    if (itemResult.rows.length === 0) {
      return res.status(404).json({
        message: "Item not found",
        debug: mappedLabel,
      });
    }

    const item = itemResult.rows[0];

    const categoryResult = await pool.query(
      `SELECT * FROM waste_categories WHERE id = $1`,
      [item.category_id],
    );

    const category = categoryResult.rows[0];

    const result = await pool.query(
      `INSERT INTO scan_history (user_id, item_id, image_url, confidence)
   VALUES ($1, $2, $3, $4)
   RETURNING id`,
      [req.user.id, item.id, imageUrl, confidence],
    );

    const scanId = result.rows[0].id;
    res.json({
      success: true,
      scanId,
      data: {
        name: item.name,
        category: category.name,
        categoryDisplayName: category.name_vi || category.name,
        categoryId: category.id,
        scrapMaterialId: item.scrap_material_id ?? null,
        wasteItemId: item.id,
        type: item.is_recyclable ? "CÓ THỂ TÁI CHẾ" : "KHÔNG THỂ TÁI CHẾ",
        action: item.disposal_instruction,
        imageUrl,
        matchPercentage: Math.round(confidence * 100),

        co2Saved: item.co2_saved || "Chưa cập nhật",
        waterSaved: item.water_saved || "Chưa cập nhật",
        decomposeTime: item.decompose_time || "Chưa cập nhật",
        minPrice: item.min_price ?? null,
        maxPrice: item.max_price ?? null,
        priceUnit: item.price_unit || null,
      },
    });
  } catch (err) {
    console.error("SCAN ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};
