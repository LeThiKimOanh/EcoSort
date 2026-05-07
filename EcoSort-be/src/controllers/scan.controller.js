const pool = require("../config/db");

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
      `SELECT * FROM waste_items WHERE ai_label = $1 LIMIT 1`,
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
        type: item.is_recyclable ? "CÓ THỂ TÁI CHẾ" : "KHÔNG THỂ TÁI CHẾ",
        action: item.disposal_instruction,
        imageUrl,
        matchPercentage: Math.round(confidence * 100),

        co2Saved: item.co2_saved || "Chưa cập nhật",
        waterSaved: item.water_saved || "Chưa cập nhật",
        decomposeTime: item.decompose_time || "Chưa cập nhật",
      },
    });
  } catch (err) {
    console.error("SCAN ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};
