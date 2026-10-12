const pool = require("../config/db");

exports.binWaste = async (req, res) => {
  const client = await pool.connect();

  try {
    const { scanId } = req.body;
    const userId = req.user.id;

    if (!scanId || !userId) {
      return res.status(400).json({
        message: "scanId and userId are required",
      });
    }

    await client.query("BEGIN");

    // 1. check scan tồn tại
    const scanCheck = await client.query(
      `SELECT id FROM scan_history WHERE id = $1 AND user_id = $2`,
      [scanId, userId],
    );

    if (scanCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Scan not found" });
    }

    // 2. insert action
    await client.query(
      `
      INSERT INTO waste_actions (scan_id, user_id, action_type, status, points)
      VALUES ($1, $2, 'BINNED', 'done', 10)
      `,
      [scanId, userId],
    );

    // 3. update points (UPSERT chuẩn)
    await client.query(
      `
      INSERT INTO user_points (user_id, total_points)
      VALUES ($1, 10)
      ON CONFLICT (user_id)
      DO UPDATE SET
        total_points = user_points.total_points + 10,
        updated_at = CURRENT_TIMESTAMP
      `,
      [userId],
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      points: 10,
      status: "done",
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.createPost = async (req, res) => {
  const client = await pool.connect();

  try {
    const { scanId } = req.body;
    const userId = req.user.id;

    if (!scanId || !userId) {
      return res.status(400).json({
        message: "scanId and userId are required",
      });
    }

    await client.query("BEGIN");

    // check scan
    const scanCheck = await client.query(
      `SELECT id FROM scan_history WHERE id = $1 AND user_id = $2`,
      [scanId, userId],
    );

    if (scanCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Scan not found" });
    }

    // insert POSTED action
    await client.query(
      `
      INSERT INTO waste_actions (scan_id, user_id, action_type, status, points)
      VALUES ($1, $2, 'POSTED', 'pending', 5)
      `,
      [scanId, userId],
    );

    // update points
    await client.query(
      `
      INSERT INTO user_points (user_id, total_points)
      VALUES ($1, 5)
      ON CONFLICT (user_id)
      DO UPDATE SET
        total_points = user_points.total_points + 5,
        updated_at = CURRENT_TIMESTAMP
      `,
      [userId],
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      points: 5,
      status: "pending",
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};
