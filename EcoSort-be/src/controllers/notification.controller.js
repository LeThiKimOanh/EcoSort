const notificationModel = require("../models/notification.model");

const list = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = parseInt(req.query.offset, 10) || 0;
    const rows = await notificationModel.listByUser(req.user.id, { limit, offset });
    res.json({
      items: rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        read: n.read_at != null,
        readAt: n.read_at,
        metadata: n.metadata,
        createdAt: n.created_at,
      })),
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const unreadCount = async (req, res) => {
  try {
    const count = await notificationModel.countUnread(req.user.id);
    res.json({ count });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const markRead = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const row = await notificationModel.markRead(req.user.id, id);
    if (!row) {
      return res.status(404).json({ message: "Không tìm thấy thông báo" });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const markAllRead = async (req, res) => {
  try {
    await notificationModel.markAllRead(req.user.id);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const remove = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const row = await notificationModel.deleteById(req.user.id, id);
    if (!row) {
      return res.status(404).json({ message: "Không tìm thấy thông báo" });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const removeMany = async (req, res) => {
  try {
    const raw = req.body?.ids;
    if (!Array.isArray(raw)) {
      return res.status(400).json({ message: "ids phải là mảng số" });
    }
    const ids = [
      ...new Set(
        raw.map((x) => parseInt(x, 10)).filter((n) => !Number.isNaN(n))
      ),
    ];
    if (ids.length === 0) {
      return res.json({ success: true, deleted: 0 });
    }
    const deleted = await notificationModel.deleteMany(req.user.id, ids);
    res.json({ success: true, deleted });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  list,
  unreadCount,
  markRead,
  markAllRead,
  remove,
  removeMany,
};
