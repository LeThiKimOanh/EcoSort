const pool = require("../config/db");

const toNullableNumber = (value, fieldName) => {
  if (value === undefined || value === null || String(value).trim() === "")
    return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    const error = new Error(`${fieldName} phải là số không âm.`);
    error.status = 400;
    throw error;
  }
  return parsed;
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback;
  return value === true || value === "true" || value === 1 || value === "1";
};

const validatePayload = (body, { creating = false } = {}) => {
  const name = String(body.name || "").trim();
  const unit = String(body.unit || "").trim();
  const minPrice = toNullableNumber(body.min_price, "Giá tối thiểu");
  const maxPrice = toNullableNumber(body.max_price, "Giá tối đa");
  if ((creating || body.name !== undefined) && !name) {
    const error = new Error("Tên vật liệu là bắt buộc.");
    error.status = 400;
    throw error;
  }
  if ((creating || body.unit !== undefined) && !unit) {
    const error = new Error("Đơn vị tính là bắt buộc.");
    error.status = 400;
    throw error;
  }
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    const error = new Error("Giá tối thiểu không được lớn hơn giá tối đa.");
    error.status = 400;
    throw error;
  }
  return {
    name,
    categoryId:
      body.category_id === "" || body.category_id == null
        ? null
        : Number(body.category_id),
    description:
      body.description == null ? null : String(body.description).trim() || null,
    unit,
    minPrice,
    maxPrice,
    isActive: toBoolean(body.is_active, true),
    isAiSupported: toBoolean(body.is_ai_supported, false),
    aiLabel: String(body.ai_label || "").trim() || null,
    isRecyclable: toBoolean(body.is_recyclable, true),
  };
};

const listSql = `
  SELECT sm.id, sm.name, sm.category_id, COALESCE(NULLIF(wc.name_vi, ''), wc.name) AS category_name,
         sm.waste_item_id, wi.name_vi AS name_vi, COALESCE(NULLIF(wi.name_vi, ''), sm.name) AS display_name,
         wi.ai_label, wi.is_recyclable,
         COALESCE(sm.description, wi.description) AS description,
         sm.unit, sm.min_price, sm.max_price, sm.image_url,
         sm.is_active, sm.created_at, sm.updated_at,
         (sm.waste_item_id IS NOT NULL AND NULLIF(BTRIM(wi.ai_label), '') IS NOT NULL) AS is_ai_supported,
         COALESCE(sm.image_url, wimg.image_url) AS display_image_url
  FROM scrap_materials sm
  LEFT JOIN waste_categories wc ON wc.id = sm.category_id
  LEFT JOIN waste_items wi ON wi.id = sm.waste_item_id
  LEFT JOIN waste_images wimg ON wimg.waste_item_id = wi.id AND wimg.is_primary = TRUE
`;

exports.listMaterials = async (req, res) => {
  try {
    const scope = String(req.query.scope || "all").toLowerCase();
    const search = String(req.query.search || "").trim();
    const active = req.query.active;
    const values = [];
    const where = [];
    if (scope === "ai")
      where.push(
        "sm.waste_item_id IS NOT NULL AND NULLIF(BTRIM(wi.ai_label), '') IS NOT NULL",
      );
    if (scope === "other")
      where.push(
        "(sm.waste_item_id IS NULL OR NULLIF(BTRIM(wi.ai_label), '') IS NULL)",
      );
    if (search) {
      values.push(`%${search}%`);
      where.push(
        `(sm.name ILIKE $${values.length} OR COALESCE(wc.name, '') ILIKE $${values.length} OR COALESCE(wi.ai_label, '') ILIKE $${values.length})`,
      );
    }
    if (active === "true" || active === "false") {
      values.push(active === "true");
      where.push(`sm.is_active = $${values.length}`);
    }
    const query = `${listSql} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY sm.name ASC`;
    const result = await pool.query(query, values);
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("LIST SCRAP MATERIALS ERROR:", error);
    return res
      .status(500)
      .json({ success: false, message: "Không thể tải danh mục phế liệu." });
  }
};

// Public lookup for the mobile app. Only active materials are returned.
exports.listPublicPrices = async (_req, res) => {
  try {
    const result = await pool.query(
      `${listSql} WHERE sm.is_active = TRUE ORDER BY wc.name NULLS LAST, sm.name ASC`,
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("PUBLIC SCRAP PRICES ERROR:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải bảng giá phế liệu." });
  }
};

exports.createMaterial = async (req, res) => {
  const client = await pool.connect();
  try {
    const data = validatePayload(req.body, { creating: true });
    if (
      data.categoryId !== null &&
      (!Number.isInteger(data.categoryId) || data.categoryId <= 0)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Danh mục không hợp lệ." });
    }
    if (data.isAiSupported && !data.aiLabel) {
      return res.status(400).json({
        success: false,
        message: "Vật liệu hỗ trợ AI cần có nhãn AI (ai_label).",
      });
    }
    if (data.isAiSupported && !data.categoryId) {
      return res.status(400).json({
        success: false,
        message: "Vật liệu hỗ trợ AI cần chọn danh mục rác.",
      });
    }

    await client.query("BEGIN");
    let wasteItemId = null;
    if (data.isAiSupported) {
      const item = await client.query(
        `INSERT INTO waste_items (name, category_id, is_recyclable, ai_label, description)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          data.name,
          data.categoryId,
          data.isRecyclable,
          data.aiLabel,
          data.description,
        ],
      );
      wasteItemId = item.rows[0].id;
    }
    const inserted = await client.query(
      `INSERT INTO scrap_materials
        (name, category_id, waste_item_id, description, unit, min_price, max_price, image_url, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        data.name,
        data.categoryId,
        wasteItemId,
        data.description,
        data.unit,
        data.minPrice,
        data.maxPrice,
        req.file?.path || null,
        data.isActive,
      ],
    );
    if (wasteItemId && req.file?.path) {
      await client.query(
        `INSERT INTO waste_images (waste_item_id, image_url, is_primary) VALUES ($1, $2, TRUE)`,
        [wasteItemId, req.file.path],
      );
    }
    await client.query("COMMIT");
    const result = await pool.query(`${listSql} WHERE sm.id = $1`, [
      inserted.rows[0].id,
    ]);
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("CREATE SCRAP MATERIAL ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : "Không thể thêm vật liệu phế liệu.",
    });
  } finally {
    client.release();
  }
};

exports.updateMaterial = async (req, res) => {
  const client = await pool.connect();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
      return res
        .status(400)
        .json({ success: false, message: "ID vật liệu không hợp lệ." });
    const currentResult = await client.query(
      `SELECT sm.*, wi.ai_label AS linked_ai_label, wi.is_recyclable AS linked_is_recyclable
       FROM scrap_materials sm LEFT JOIN waste_items wi ON wi.id = sm.waste_item_id WHERE sm.id = $1`,
      [id],
    );
    if (!currentResult.rowCount)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy vật liệu phế liệu." });
    const current = currentResult.rows[0];
    const data = validatePayload({
      name: req.body.name ?? current.name,
      category_id: req.body.category_id ?? current.category_id,
      description: req.body.description ?? current.description,
      unit: req.body.unit ?? current.unit,
      min_price:
        req.body.min_price === undefined
          ? current.min_price
          : req.body.min_price,
      max_price:
        req.body.max_price === undefined
          ? current.max_price
          : req.body.max_price,
      is_active:
        req.body.is_active === undefined
          ? current.is_active
          : req.body.is_active,
      is_ai_supported: current.linked_ai_label
        ? true
        : req.body.is_ai_supported,
      ai_label: req.body.ai_label ?? current.linked_ai_label,
      is_recyclable:
        req.body.is_recyclable ?? current.linked_is_recyclable ?? true,
    });
    if (data.isAiSupported && !current.waste_item_id && !data.aiLabel) {
      return res.status(400).json({
        success: false,
        message: "Vật liệu hỗ trợ AI cần có nhãn AI (ai_label).",
      });
    }
    if (data.isAiSupported && !data.categoryId) {
      return res.status(400).json({
        success: false,
        message: "Vật liệu hỗ trợ AI cần chọn danh mục rác.",
      });
    }
    if (
      data.categoryId !== null &&
      (!Number.isInteger(data.categoryId) || data.categoryId <= 0)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Danh mục không hợp lệ." });
    }

    await client.query("BEGIN");
    let wasteItemId = current.waste_item_id;
    if (wasteItemId) {
      await client.query(
        `UPDATE waste_items SET name=$1, category_id=$2, ai_label=COALESCE($3, ai_label),
         is_recyclable=$4, description=$5 WHERE id=$6`,
        [
          data.name,
          data.categoryId,
          data.aiLabel,
          data.isRecyclable,
          data.description,
          wasteItemId,
        ],
      );
    } else if (data.isAiSupported) {
      const item = await client.query(
        `INSERT INTO waste_items (name, category_id, is_recyclable, ai_label, description)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [
          data.name,
          data.categoryId,
          data.isRecyclable,
          data.aiLabel,
          data.description,
        ],
      );
      wasteItemId = item.rows[0].id;
    }
    await client.query(
      `UPDATE scrap_materials SET name=$1, category_id=$2, waste_item_id=$3, description=$4,
       unit=$5, min_price=$6, max_price=$7, image_url=COALESCE($8, image_url), is_active=$9, updated_at=NOW()
       WHERE id=$10`,
      [
        data.name,
        data.categoryId,
        wasteItemId,
        data.description,
        data.unit,
        data.minPrice,
        data.maxPrice,
        req.file?.path || null,
        data.isActive,
        id,
      ],
    );
    if (wasteItemId && req.file?.path) {
      await client.query(
        "UPDATE waste_images SET is_primary=FALSE WHERE waste_item_id=$1",
        [wasteItemId],
      );
      await client.query(
        "INSERT INTO waste_images (waste_item_id, image_url, is_primary) VALUES ($1,$2,TRUE)",
        [wasteItemId, req.file.path],
      );
    }
    await client.query("COMMIT");
    const result = await pool.query(`${listSql} WHERE sm.id = $1`, [id]);
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("UPDATE SCRAP MATERIAL ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : "Không thể cập nhật vật liệu phế liệu.",
    });
  } finally {
    client.release();
  }
};

exports.deleteMaterial = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
      return res
        .status(400)
        .json({ success: false, message: "ID vật liệu không hợp lệ." });
    const linked = await pool.query(
      "SELECT waste_item_id FROM scrap_materials WHERE id=$1",
      [id],
    );
    if (!linked.rowCount)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy vật liệu phế liệu." });
    if (linked.rows[0].waste_item_id) {
      return res.status(409).json({
        success: false,
        message:
          "Vật liệu đang liên kết với nhận diện AI. Hãy tạm ngưng thay vì xóa để giữ lịch sử quét.",
      });
    }
    const result = await pool.query(
      "DELETE FROM scrap_materials WHERE id=$1 RETURNING id",
      [id],
    );
    if (!result.rowCount)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy vật liệu phế liệu." });
    // Không xóa waste_items liên kết để tránh ảnh hưởng lịch sử quét AI.
    res.json({ success: true, message: "Đã xóa khỏi danh mục phế liệu." });
  } catch (error) {
    console.error("DELETE SCRAP MATERIAL ERROR:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể xóa vật liệu phế liệu." });
  }
};

exports.listWasteCategories = async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          id,
          name,
          COALESCE(NULLIF(name_vi, ''), name) AS display_name
       FROM waste_categories
       ORDER BY name`,
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("LIST SCRAP CATEGORIES ERROR:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải danh mục rác." });
  }
};
