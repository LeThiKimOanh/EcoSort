const pool = require("../config/db");

// GET ALL USERS
exports.getAllUsers = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users");

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    console.error("🔥 ERROR HERE:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE USER
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query("DELETE FROM users WHERE id = $1", [id]);

    res.json({
      success: true,
      message: "Xóa thành công",
    });
  } catch (err) {
    console.error("🔥 DELETE ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// UPDATE USER
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, role, is_active } = req.body;

    // Check if user exists
    const userCheck = await pool.query("SELECT id FROM users WHERE id = $1", [id]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Người dùng không tồn tại",
      });
    }

    // Update user
    await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2, phone = $3, role = $4, is_active = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [full_name, email, phone, role, is_active, id]
    );

    res.json({
      success: true,
      message: "Cập nhật thành công",
    });
  } catch (err) {
    console.error("🔥 UPDATE ERROR:", err);

    // Handle unique constraint violation for email
    if (err.code === '23505') {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng bởi tài khoản khác",
      });
    }

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
