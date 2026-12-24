const pool = require("../config/db");

// ==========================================
// GROUP CATEGORY AND WASTE ITEMS
// ==========================================
const groupCategories = (rows) => {
  const categories = [];

  rows.forEach((row) => {
    let category = categories.find((cat) => cat.id === row.category_id);

    // Tạo category nếu chưa tồn tại
    if (!category) {
      category = {
        id: row.category_id,
        name: row.category_name,
        name_vi: row.category_name_vi || null,
        display_name: row.category_name_vi || row.category_name,
        description: row.description,
        items: [],
      };

      categories.push(category);
    }

    // Thêm item vào category tương ứng
    // item_id có thể null khi category chưa có item
    if (row.item_id) {
      category.items.push({
        id: row.item_id,
        category_id: row.category_id,

        // Tên tiếng Anh
        name: row.item_name,

        // Tên tiếng Việt
        name_vi: row.item_name_vi || null,

        // Tên dùng để hiển thị
        display_name: row.item_name_vi || row.item_name,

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

// ==========================================
// GET RECYCLABLE WASTE
// ==========================================
exports.getRecyclableWaste = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         wc.id AS category_id,
         wc.name AS category_name,
         wc.name_vi AS category_name_vi,
         wc.description,

         wi.id AS item_id,
         wi.name AS item_name,
         wi.name_vi AS item_name_vi,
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

       INNER JOIN waste_items wi
         ON wi.category_id = wc.id

       LEFT JOIN waste_images wimg
         ON wimg.waste_item_id = wi.id
         AND wimg.is_primary = TRUE

       LEFT JOIN scrap_materials sm
         ON sm.waste_item_id = wi.id
         AND sm.is_active = TRUE

       WHERE wi.is_recyclable = TRUE

       ORDER BY wc.name, wi.name`,
    );

    const categories = groupCategories(result.rows);

    res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    console.error("WASTE QUERY ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ==========================================
// GET ALL WASTE CATEGORIES AND ITEMS
// ==========================================
exports.getAllWasteCategories = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         wc.id AS category_id,
         wc.name AS category_name,
         wc.name_vi AS category_name_vi,
         wc.description,

         wi.id AS item_id,
         wi.name AS item_name,
         wi.name_vi AS item_name_vi,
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

       LEFT JOIN waste_items wi
         ON wi.category_id = wc.id

       LEFT JOIN waste_images wimg
         ON wimg.waste_item_id = wi.id
         AND wimg.is_primary = TRUE

       LEFT JOIN scrap_materials sm
         ON sm.waste_item_id = wi.id
         AND sm.is_active = TRUE

       ORDER BY wc.name, wi.name`,
    );

    const categories = groupCategories(result.rows);

    res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    console.error("GET ALL WASTE CATEGORIES ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ==========================================
// CREATE WASTE ITEM
// ==========================================
exports.createWasteItem = async (req, res) => {
  try {
    const {
      name,
      name_vi,
      category_id,
      is_recyclable = false,
      note,
      ai_label,
      disposal_instruction,
      description,
    } = req.body;

    // Kiểm tra dữ liệu bắt buộc
    if (!name || !category_id) {
      return res.status(400).json({
        success: false,
        message: "Tên mục và danh mục là bắt buộc.",
      });
    }

    const createItem = await pool.query(
      `INSERT INTO waste_items (
         name,
         name_vi,
         category_id,
         is_recyclable,
         note,
         ai_label,
         disposal_instruction,
         description
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        name,
        name_vi || null,
        category_id,
        is_recyclable === true || is_recyclable === "true",
        note || null,
        ai_label || null,
        disposal_instruction || null,
        description || null,
      ],
    );

    const item = createItem.rows[0];

    // Upload ảnh nếu có
    if (req.file && req.file.path) {
      await pool.query(
        `UPDATE waste_images
         SET is_primary = FALSE
         WHERE waste_item_id = $1`,
        [item.id],
      );

      await pool.query(
        `INSERT INTO waste_images (
           waste_item_id,
           image_url,
           is_primary
         )
         VALUES ($1, $2, TRUE)`,
        [item.id, req.file.path],
      );

      item.image_url = req.file.path;
    }

    res.status(201).json({
      success: true,
      message: "Thêm mục rác thành công.",
      data: item,
    });
  } catch (err) {
    console.error("CREATE WASTE ITEM ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ==========================================
// UPDATE WASTE ITEM
// ==========================================
exports.updateWasteItem = async (req, res) => {
  try {
    const itemId = req.params.id;

    const {
      name,
      name_vi,
      category_id,
      is_recyclable,
      note,
      ai_label,
      disposal_instruction,
      description,
    } = req.body;

    // Tìm item hiện tại
    const existingResult = await pool.query(
      `SELECT *
       FROM waste_items
       WHERE id = $1`,
      [itemId],
    );

    if (existingResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy mục rác.",
      });
    }

    const existing = existingResult.rows[0];

    // ======================================
    // MERGE DATA
    // ======================================
    const updatedName = name ?? existing.name;

    const updatedNameVi = name_vi ?? existing.name_vi;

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

    // ======================================
    // UPDATE DATABASE
    // ======================================
    const updateItem = await pool.query(
      `UPDATE waste_items
       SET
         name = $1,
         name_vi = $2,
         category_id = $3,
         is_recyclable = $4,
         note = $5,
         ai_label = $6,
         disposal_instruction = $7,
         description = $8

       WHERE id = $9

       RETURNING *`,
      [
        updatedName,
        updatedNameVi,
        updatedCategory,
        updatedRecyclable,
        updatedNote || null,
        updatedAiLabel || null,
        updatedInstruction || null,
        updatedDescription || null,
        itemId,
      ],
    );

    const item = updateItem.rows[0];

    // ======================================
    // UPDATE IMAGE IF UPLOADED
    // ======================================
    if (req.file && req.file.path) {
      await pool.query(
        `UPDATE waste_images
         SET is_primary = FALSE
         WHERE waste_item_id = $1`,
        [itemId],
      );

      await pool.query(
        `INSERT INTO waste_images (
           waste_item_id,
           image_url,
           is_primary
         )
         VALUES ($1, $2, TRUE)`,
        [itemId, req.file.path],
      );

      item.image_url = req.file.path;
    }

    res.json({
      success: true,
      message: "Cập nhật mục rác thành công.",
      data: item,
    });
  } catch (err) {
    console.error("UPDATE WASTE ITEM ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ==========================================
// DELETE WASTE ITEM
// ==========================================
exports.deleteWasteItem = async (req, res) => {
  try {
    const itemId = req.params.id;

    // Xóa ảnh liên quan
    await pool.query(
      `DELETE FROM waste_images
       WHERE waste_item_id = $1`,
      [itemId],
    );

    await pool.query(
      `UPDATE scan_history
       SET item_id = NULL
       WHERE item_id = $1`,
      [itemId],
    );

    // Xóa item
    const deleted = await pool.query(
      `DELETE FROM waste_items
       WHERE id = $1
       RETURNING *`,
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
      message: "Xóa mục rác thành công.",
      data: deleted.rows[0],
    });
  } catch (err) {
    console.error("DELETE WASTE ITEM ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateWasteCategory = async (req, res) => {
  try {
    const categoryId = req.params.id;
    const { name, name_vi, description, recyclable } = req.body;
    const existing = await pool.query(
      `SELECT * FROM waste_categories WHERE id = $1`,
      [categoryId],
    );
    if (existing.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục.",
      });
    }

    const current = existing.rows[0];
    const updated = await pool.query(
      `UPDATE waste_categories
       SET name = $1,
           name_vi = $2,
           description = $3,
           recyclable = $4
       WHERE id = $5
       RETURNING *`,
      [
        name ?? current.name,
        typeof name_vi === "undefined" ? current.name_vi : name_vi,
        typeof description === "undefined" ? current.description : description,
        typeof recyclable === "undefined"
          ? current.recyclable
          : recyclable === true || recyclable === "true",
        categoryId,
      ],
    );

    res.json({
      success: true,
      message: "Cập nhật danh mục thành công.",
      data: updated.rows[0],
    });
  } catch (err) {
    console.error("UPDATE WASTE CATEGORY ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.deleteWasteCategory = async (req, res) => {
  try {
    const categoryId = req.params.id;
    const items = await pool.query(
      `SELECT id FROM waste_items WHERE category_id = $1 LIMIT 1`,
      [categoryId],
    );
    if (items.rowCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Hãy xóa hết mục rác trong danh mục trước khi xóa danh mục.",
      });
    }

    const deleted = await pool.query(
      `DELETE FROM waste_categories WHERE id = $1 RETURNING *`,
      [categoryId],
    );
    if (deleted.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục.",
      });
    }

    res.json({
      success: true,
      message: "Xóa danh mục thành công.",
      data: deleted.rows[0],
    });
  } catch (err) {
    console.error("DELETE WASTE CATEGORY ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
