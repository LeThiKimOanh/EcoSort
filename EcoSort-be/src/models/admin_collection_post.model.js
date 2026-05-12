const db = require("../config/db");

class CollectionPostModel {
  static async getAll(filters = {}) {
    let query = `
      SELECT 
        cp.*,
        u.full_name AS user_name,
        c.full_name AS collector_name
      FROM collection_posts cp
      LEFT JOIN users u ON cp.user_id = u.id
      LEFT JOIN users c ON cp.collector_id = c.id
      WHERE 1=1
    `;

    const values = [];
    let index = 1;

    if (filters.status) {
      query += ` AND cp.status = $${index++}`;
      values.push(filters.status);
    }

    if (filters.waste_type) {
      query += ` AND cp.waste_type = $${index++}`;
      values.push(filters.waste_type);
    }

    if (filters.keyword) {
      query += `
        AND (
          cp.title ILIKE $${index}
          OR u.full_name ILIKE $${index}
        )
      `;
      values.push(`%${filters.keyword}%`);
      index++;
    }

    query += ` ORDER BY cp.created_at DESC`;

    return db.query(query, values);
  }

  static async getById(id) {
    return db.query(
      `
      SELECT 
        cp.*,
        u.full_name AS user_name,
        c.full_name AS collector_name
      FROM collection_posts cp
      LEFT JOIN users u ON cp.user_id = u.id
      LEFT JOIN users c ON cp.collector_id = c.id
      WHERE cp.id = $1
      `,
      [id],
    );
  }

  static async updateStatus(id, status, reject_reason = null) {
    return db.query(
      `
      UPDATE collection_posts
      SET 
        status = $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      [status, id],
    );
  }

  static async delete(id) {
    return db.query(`DELETE FROM collection_posts WHERE id = $1`, [id]);
  }

  static async getDashboardStats() {
    return db.query(`
      SELECT
        COUNT(*) AS total_posts,

        COUNT(*) FILTER (
          WHERE approval_status = 'PENDING'
        ) AS pending_posts,

        COUNT(*) FILTER (
          WHERE COALESCE(collection_status, status) = 'COMPLETED'
        ) AS completed_posts,

        COALESCE(SUM(quantity_value),0) AS total_quantity
      FROM collection_posts
    `);
  }
}

module.exports = CollectionPostModel;
