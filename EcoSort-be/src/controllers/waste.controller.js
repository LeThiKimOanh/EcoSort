const pool = require("../config/db");

const groupCategories = (rows) => {
  const categories = [];

  rows.forEach((row) => {
    let category = categories.find((cat) => cat.id === row.category_id);

    // Tạo category nếu chưa tồn tại trong mảng
    if (!category) {
      category = {
        id: row.category_id,
        name: row.category_name,
        description: row.description,
        items: [],
      };

      categories.push(category);
    }

    // Nếu có item thì push vào mảng items của category tương ứng
    if (row.item_id) {
      category.items.push({
        id: row.item_id,
        name: row.item_name,
        is_recyclable: row.item_is_recyclable,
        note: row.note,
        ai_label: row.ai_label,
        disposal_instruction: row.disposal_instruction,
        description: row.item_description || null,
        image_url: row.image_url || null,
        min_price: row.min_price ?? null,
        max_price: row.max_price ?? null,
        unit: row.price_unit || null,
        scrap_material_id: row.scrap_material_id ?? null,
      });
    }
  });

  return categories;
};

exports.getRecyclableWaste = async (req, res) => {
  try {
    // Dùng INNER JOIN để chỉ lấy ra các item có is_recyclable = true
    const result = await pool.query(
      `SELECT
         wc.id AS category_id,
         wc.name AS category_name,
         wc.description,
         wi.id AS item_id,
         wi.name AS item_name,
         wi.is_recyclable AS item_is_recyclable,
         wi.note,
         wi.ai_label,
         wi.disposal_instruction,
         wi.description AS item_description,
         wimg.image_url,
         sm.id AS scrap_material_id,
         sm.min_price,
         sm.max_price,
         sm.unit AS price_unit
       FROM waste_categories wc
       INNER JOIN waste_items wi ON wi.category_id = wc.id
       LEFT JOIN waste_images wimg ON wimg.waste_item_id = wi.id AND wimg.is_primary = TRUE
       LEFT JOIN scrap_materials sm ON sm.waste_item_id = wi.id AND sm.is_active = TRUE
       WHERE wi.is_recyclable = TRUE
       ORDER BY wc.name, wi.name`,
    );

    const categories = groupCategories(result.rows);

    res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    console.error("🔥 WASTE QUERY ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllWasteCategories = async (req, res) => {
  try {
    // LEFT JOIN để lấy tất cả category, kể cả category chưa có item nào
    const result = await pool.query(
      `SELECT
         wc.id AS category_id,
         wc.name AS category_name,
         wc.description,
         wi.id AS item_id,
         wi.name AS item_name,
         wi.is_recyclable AS item_is_recyclable,
         wi.note,
         wi.ai_label,
         wi.disposal_instruction,
         wi.description AS item_description,
         wimg.image_url,
         sm.id AS scrap_material_id,
         sm.min_price,
         sm.max_price,
         sm.unit AS price_unit
       FROM waste_categories wc
       LEFT JOIN waste_items wi ON wi.category_id = wc.id
       LEFT JOIN waste_images wimg ON wimg.waste_item_id = wi.id AND wimg.is_primary = TRUE
       LEFT JOIN scrap_materials sm ON sm.waste_item_id = wi.id AND sm.is_active = TRUE
       ORDER BY wc.name, wi.name`,
    );

    const categories = groupCategories(result.rows);

    res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    console.error("🔥 WASTE QUERY ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.createWasteItem = async (req, res) => {
  try {
    const {
      name,
      category_id,
      is_recyclable = false,
      note,
      ai_label,
      disposal_instruction,
      description,
    } = req.body;

    if (!name || !category_id) {
      return res.status(400).json({
        success: false,
        message: "Tên mục và danh mục là bắt buộc.",
      });
    }

    const createItem = await pool.query(
      `INSERT INTO waste_items(name, category_id, is_recyclable, note, ai_label, disposal_instruction, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name,
        category_id,
        is_recyclable === true || is_recyclable === "true",
        note || null,
        ai_label || null,
        disposal_instruction || null,
        description || null,
      ],
    );

    const item = createItem.rows[0];

    if (req.file && req.file.path) {
      await pool.query(
        `UPDATE waste_images SET is_primary = FALSE WHERE waste_item_id = $1`,
        [item.id],
      );

      await pool.query(
        `INSERT INTO waste_images (waste_item_id, image_url, is_primary)
         VALUES ($1, $2, TRUE)`,
        [item.id, req.file.path],
      );

      item.image_url = req.file.path;
    }

    res.json({
      success: true,
      data: item,
    });
  } catch (err) {
    console.error("🔥 CREATE WASTE ITEM ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateWasteItem = async (req, res) => {
  try {
    const itemId = req.params.id;

    const {
      name,
      category_id, // 🔥 thêm
      is_recyclable,
      note,
      ai_label,
      disposal_instruction,
      description,
    } = req.body;

    console.log("BODY:", req.body); // 🧪 debug

    const existingResult = await pool.query(
      `SELECT * FROM waste_items WHERE id = $1`,
      [itemId],
    );

    if (existingResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy mục rác.",
      });
    }

    const existing = existingResult.rows[0];

    // ===== MERGE DATA =====
    const updatedName = name ?? existing.name;

    const updatedCategory =
      typeof category_id === "undefined" ? existing.category_id : category_id;

    const updatedRecyclable =
      typeof is_recyclable === "undefined"
        ? existing.is_recyclable
        : is_recyclable === true || is_recyclable === "true";

    const updatedNote = typeof note === "undefined" ? existing.note : note;

    const updatedAiLabel =
      typeof ai_label === "undefined" ? existing.ai_label : ai_label;

    const updatedInstruction =
      typeof disposal_instruction === "undefined"
        ? existing.disposal_instruction
        : disposal_instruction;

    const updatedDescription =
      typeof description === "undefined" ? existing.description : description;

    // ===== UPDATE DB =====
    const updateItem = await pool.query(
      `UPDATE waste_items
       SET name = $1,
           category_id = $2, -- 🔥 thêm
           is_recyclable = $3,
           note = $4,
           ai_label = $5,
           disposal_instruction = $6,
           description = $7
       WHERE id = $8
       RETURNING *`,
      [
        updatedName,
        updatedCategory,
        updatedRecyclable,
        updatedNote || null,
        updatedAiLabel || null,
        updatedInstruction || null,
        updatedDescription || null,
        itemId,
      ],
    );

    console.log("UPDATED ROW:", updateItem.rowCount); // 🧪 debug

    const item = updateItem.rows[0];

    // ❗ Nếu KHÔNG upload ảnh → bỏ luôn đoạn này cũng được
    if (req.file && req.file.path) {
      await pool.query(
        `UPDATE waste_images SET is_primary = FALSE WHERE waste_item_id = $1`,
        [itemId],
      );

      await pool.query(
        `INSERT INTO waste_images (waste_item_id, image_url, is_primary)
         VALUES ($1, $2, TRUE)`,
        [itemId, req.file.path],
      );

      item.image_url = req.file.path;
    }

    res.json({
      success: true,
      data: item,
    });
  } catch (err) {
    console.error("🔥 UPDATE WASTE ITEM ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.deleteWasteItem = async (req, res) => {
  try {
    const itemId = req.params.id;

    await pool.query(`DELETE FROM waste_images WHERE waste_item_id = $1`, [
      itemId,
    ]);
    const deleted = await pool.query(
      `DELETE FROM waste_items WHERE id = $1 RETURNING *`,
      [itemId],
    );

    if (deleted.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy mục rác.",
      });
    }

    res.json({
      success: true,
      data: deleted.rows[0],
    });
  } catch (err) {
    console.error("🔥 DELETE WASTE ITEM ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
