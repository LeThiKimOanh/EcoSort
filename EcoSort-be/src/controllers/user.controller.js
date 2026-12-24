const pool = require("../config/db");

// GET ALL USERS
exports.getAllUsers = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users");
    const data = result.rows.map((row) => {
      const { password, ...safe } = row;
      return safe;
    });

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};


// GET USER BY ID (FULL PROFILE)
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        id,
        full_name,
        email,
        phone,
        role,
        collector_status,
        avatar_url,
        is_active,
        is_verified,
        created_at,
        updated_at,
        user_code,
        date_of_birth,
        district,
        address
      FROM users
      WHERE id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE USER
const isSafeIdent = (value) => /^[a-z_][a-z0-9_]*$/.test(String(value || ""));

const tableExists = async (client, tableName) => {
  const result = await client.query(
    `SELECT 1 FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = $1`,
    [tableName],
  );
  return result.rowCount > 0;
};

exports.deleteUser = async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query("SELECT id FROM users WHERE id = $1", [
      id,
    ]);
    if (!existing.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (
      (await tableExists(client, "chat_conversations")) &&
      (await tableExists(client, "collection_post_offers")) &&
      (await tableExists(client, "collection_posts"))
    ) {
      const relatedOffers = `
        SELECT o.id
        FROM collection_post_offers o
        JOIN collection_posts p ON p.id = o.post_id
        WHERE p.user_id = $1 OR o.collector_id = $1
      `;
      if (await tableExists(client, "chat_messages")) {
        await client.query(
          `DELETE FROM chat_messages
           WHERE sender_id = $1
              OR conversation_id IN (
                SELECT c.id FROM chat_conversations c
                WHERE c.offer_id IN (${relatedOffers})
              )`,
          [id],
        );
      }
      await client.query(
        `DELETE FROM chat_conversations
         WHERE offer_id IN (${relatedOffers})`,
        [id],
      );
    }

    const fkResult = await client.query(`
      SELECT
        kcu.table_name,
        kcu.column_name,
        rc.delete_rule,
        cols.is_nullable
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
       AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu
        ON ccu.constraint_name = tc.constraint_name
       AND ccu.table_schema = tc.table_schema
      JOIN information_schema.referential_constraints rc
        ON rc.constraint_name = tc.constraint_name
       AND rc.constraint_schema = tc.table_schema
      JOIN information_schema.columns cols
        ON cols.table_schema = kcu.table_schema
       AND cols.table_name = kcu.table_name
       AND cols.column_name = kcu.column_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND ccu.table_name = 'users'
    `);

    for (const fk of fkResult.rows) {
      const rule = String(fk.delete_rule || "").toUpperCase();
      if (rule === "CASCADE" || rule === "SET NULL" || rule === "SET DEFAULT") {
        continue;
      }
      if (!isSafeIdent(fk.table_name) || !isSafeIdent(fk.column_name)) continue;
      if (String(fk.is_nullable).toUpperCase() === "YES") {
        await client.query(
          `UPDATE ${fk.table_name} SET ${fk.column_name} = NULL WHERE ${fk.column_name} = $1`,
          [id],
        );
      } else {
        await client.query(
          `DELETE FROM ${fk.table_name} WHERE ${fk.column_name} = $1`,
          [id],
        );
      }
    }

    await client.query("DELETE FROM users WHERE id = $1", [id]);
    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Xóa thành công",
    });
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    res.status(500).json({
      success: false,
      message: err.message,
    });
  } finally {
    client.release();
  }
};

// UPDATE USER
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, role, is_active } = req.body;

    await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2, phone = $3, role = $4, is_active = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [full_name, email, phone, role, is_active, id],
    );

    res.json({
      success: true,
      message: "Cập nhật thành công",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
