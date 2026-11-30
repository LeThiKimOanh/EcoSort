const chatModel = require("../models/chat.model");

const handleError = (res, error, context) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      code: error.code,
      message: error.message,
    });
  }
  if (error.code === "22P02") {
    return res.status(400).json({
      success: false,
      message: "ID phòng chat không hợp lệ",
    });
  }
  console.error(`${context}:`, error);
  return res.status(500).json({
    success: false,
    message: "Không thể xử lý yêu cầu chat",
  });
};

exports.listConversations = async (req, res) => {
  try {
    const conversations = await chatModel.listConversationsForUser(req.user.id);
    return res.json({ success: true, data: conversations });
  } catch (error) {
    return handleError(res, error, "LIST CHAT CONVERSATIONS ERROR");
  }
};

exports.ensureConversation = async (req, res) => {
  try {
    const conversation = await chatModel.ensureConversationForPost(
      req.body?.postId,
      req.user.id,
    );
    return res.json({ success: true, data: conversation });
  } catch (error) {
    return handleError(res, error, "ENSURE CHAT CONVERSATION ERROR");
  }
};

exports.listMessages = async (req, res) => {
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const parsedOffset = Number.parseInt(req.query.offset, 10);
  const limit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 100)
    : 30;
  const offset = Number.isFinite(parsedOffset)
    ? Math.min(Math.max(parsedOffset, 0), 1000000)
    : 0;

  try {
    const result = await chatModel.listMessagesForUser(
      req.params.conversationId,
      req.user.id,
      { limit, offset },
    );
    return res.json({
      success: true,
      data: {
        conversation: result.conversation,
        messages: result.messages,
        pagination: { limit, offset, hasMore: result.hasMore },
      },
    });
  } catch (error) {
    return handleError(res, error, "LIST CHAT MESSAGES ERROR");
  }
};
