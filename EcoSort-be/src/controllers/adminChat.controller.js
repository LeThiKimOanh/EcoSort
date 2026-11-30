const adminChatModel = require("../models/adminChat.model");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHAT_STATUSES = new Set(["active", "closed"]);

const parsePagination = (query) => {
  const parsedLimit = Number.parseInt(query.limit, 10);
  const parsedOffset = Number.parseInt(query.offset, 10);
  return {
    limit: Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), 100)
      : 50,
    offset: Number.isFinite(parsedOffset)
      ? Math.min(Math.max(parsedOffset, 0), 1000000)
      : 0,
  };
};

const reportError = (res, error, context) => {
  if (error.code === "22P02") {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  console.error(`${context}:`, error);
  return res.status(500).json({
    success: false,
    message: "Không thể tải dữ liệu chat",
  });
};

exports.listChats = async (req, res) => {
  const status = String(req.query.status || "").trim().toLowerCase();
  if (status && !CHAT_STATUSES.has(status)) {
    return res.status(400).json({
      success: false,
      message: "Trạng thái phòng chat không hợp lệ",
    });
  }

  const { limit, offset } = parsePagination(req.query);
  const search = String(req.query.search || "").trim().slice(0, 120);
  try {
    const result = await adminChatModel.listChats({
      search,
      status,
      limit,
      offset,
    });
    return res.json({
      success: true,
      data: result.items,
      pagination: { total: result.total, limit, offset },
    });
  } catch (error) {
    return reportError(res, error, "ADMIN LIST CHATS ERROR");
  }
};

exports.getChatDetail = async (req, res) => {
  if (!UUID_PATTERN.test(req.params.conversationId)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  try {
    const conversation = await adminChatModel.getChatById(
      req.params.conversationId,
    );
    if (!conversation) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy phòng chat" });
    }
    return res.json({ success: true, data: conversation });
  } catch (error) {
    return reportError(res, error, "ADMIN GET CHAT DETAIL ERROR");
  }
};

exports.listMessages = async (req, res) => {
  if (!UUID_PATTERN.test(req.params.conversationId)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  const { limit, offset } = parsePagination(req.query);
  try {
    const result = await adminChatModel.listMessages(
      req.params.conversationId,
      { limit, offset },
    );
    if (!result) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy phòng chat" });
    }
    return res.json({
      success: true,
      data: result.items,
      pagination: { limit, offset, hasMore: result.hasMore },
    });
  } catch (error) {
    return reportError(res, error, "ADMIN LIST CHAT MESSAGES ERROR");
  }
};
