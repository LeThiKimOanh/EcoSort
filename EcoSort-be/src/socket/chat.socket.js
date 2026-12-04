const jwt = require("jsonwebtoken");
const chatModel = require("../models/chat.model");
const notificationModel = require("../models/notification.model");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const conversationRoom = (conversationId) => `chat:${conversationId}`;
const userRoom = (userId) => `user:${userId}`;

const getConversationId = (payload) =>
  typeof payload === "string" ? payload : payload?.conversationId;

const normalizeMessage = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw chatModel.createChatError(
      400,
      "INVALID_MESSAGE",
      "Nội dung tin nhắn không hợp lệ",
    );
  }

  const messageType = payload.messageType || payload.message_type || "text";
  const rawMessage = typeof payload.message === "string" ? payload.message : "";
  const message = rawMessage.trim() ? rawMessage : null;

  if (message && message.length > 5000) {
    throw chatModel.createChatError(
      400,
      "MESSAGE_TOO_LONG",
      "Tin nhắn không được vượt quá 5.000 ký tự",
    );
  }
  if (messageType === "text") {
    if (!message) {
      throw chatModel.createChatError(
        400,
        "EMPTY_MESSAGE",
        "Vui lòng nhập nội dung tin nhắn",
      );
    }
    return {
      message,
      messageType,
      imageUrl: null,
      cloudinaryPublicId: null,
      locationLatitude: null,
      locationLongitude: null,
    };
  }

  if (messageType === "location") {
    const rawLatitude = payload.locationLatitude ?? payload.latitude;
    const rawLongitude = payload.locationLongitude ?? payload.longitude;
    const parseCoordinate = (value) => {
      if (
        value == null ||
        (typeof value === "string" && value.trim() === "")
      ) {
        return Number.NaN;
      }
      return Number(value);
    };
    const latitude = parseCoordinate(rawLatitude);
    const longitude = parseCoordinate(rawLongitude);
    if (
      rawLatitude == null ||
      rawLongitude == null ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw chatModel.createChatError(
        400,
        "INVALID_CHAT_LOCATION",
        "Vị trí chia sẻ không hợp lệ",
      );
    }
    return {
      message: "Vị trí được chia sẻ",
      messageType,
      imageUrl: null,
      cloudinaryPublicId: null,
      locationLatitude: latitude,
      locationLongitude: longitude,
    };
  }

  if (messageType !== "image") {
    throw chatModel.createChatError(
      400,
      "INVALID_MESSAGE_TYPE",
      "Loại tin nhắn không được hỗ trợ",
    );
  }

  const imageUrl = payload.imageUrl || payload.image_url;
  const cloudinaryPublicId =
    payload.cloudinaryPublicId || payload.cloudinary_public_id;
  let parsedUrl;
  if (typeof imageUrl === "string" && imageUrl.length <= 2048) {
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      parsedUrl = null;
    }
  }
  if (
    !parsedUrl ||
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "res.cloudinary.com" ||
    typeof cloudinaryPublicId !== "string" ||
    !cloudinaryPublicId.trim() ||
    cloudinaryPublicId.length > 255
  ) {
    throw chatModel.createChatError(
      400,
      "INVALID_CHAT_IMAGE",
      "Ảnh chat phải được tải lên Cloudinary hợp lệ",
    );
  }

  return {
    message,
    messageType,
    imageUrl,
    cloudinaryPublicId: cloudinaryPublicId.trim(),
    locationLatitude: null,
    locationLongitude: null,
  };
};

const acknowledge = (socket, callback, payload) => {
  if (typeof callback === "function") {
    callback(payload);
  } else if (!payload.success) {
    socket.emit("chat:error", payload);
  }
};

const errorPayload = (error, eventName) => {
  if (error.status) {
    return {
      success: false,
      code: error.code,
      message: error.message,
    };
  }
  if (error.code === "22P02") {
    return {
      success: false,
      code: "INVALID_ID",
      message: "ID phòng chat không hợp lệ",
    };
  }
  console.error(`CHAT SOCKET ${eventName} ERROR:`, error);
  return {
    success: false,
    code: "CHAT_ERROR",
    message: "Không thể xử lý yêu cầu chat",
  };
};

const orderCode = (postId) =>
  String(postId || "")
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase();

const buildMessageNotification = (conversation, recipientId, unreadCount) => {
  const recipientIsOwner = conversation.owner_id === recipientId;
  const senderName = recipientIsOwner
    ? conversation.collector_name || "người thu gom"
    : conversation.owner_name || "người dân";
  const senderRole = recipientIsOwner ? "người thu gom" : "người dân";
  const count = Math.max(1, Number(unreadCount) || 1);
  const code = orderCode(conversation.post_id);
  return {
    user_id: recipientId,
    type: "chat_message",
    title: "Tin nhắn chưa đọc",
    body: `Bạn có +${count} tin nhắn mới từ ${senderRole} ${senderName} chưa đọc.${
      code ? ` Mã đơn ${code}.` : ""
    }`,
    metadata: {
      action: "view_chat",
      conversationId: conversation.id,
      offerId: conversation.offer_id,
      postId: conversation.post_id,
      postTitle: conversation.post_title,
      unreadCount: count,
      senderName,
      senderRole,
    },
  };
};

const syncChatDigest = async (conversation, recipientId) => {
  const unread = await chatModel.countUnreadForUser(conversation.id, recipientId);
  if (!unread) {
    await notificationModel.clearChatDigest(recipientId, conversation.id);
    return;
  }
  await notificationModel.upsertChatDigest(
    buildMessageNotification(conversation, recipientId, unread),
  );
};

const registerChatSocket = (io) => {
  io.use((socket, next) => {
    const authorization = socket.handshake.headers?.authorization;
    const rawToken =
      socket.handshake.auth?.token ||
      socket.handshake.auth?.accessToken ||
      authorization;
    const token = String(rawToken || "").replace(/^Bearer\s+/i, "");
    if (!token) return next(new Error("UNAUTHORIZED"));

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (typeof payload.id !== "string" || !UUID_PATTERN.test(payload.id)) {
        return next(new Error("UNAUTHORIZED"));
      }
      socket.data.userId = String(payload.id);
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    socket.join(userRoom(userId));

    socket.on("chat:join", async (payload, callback) => {
      try {
        const conversationId = getConversationId(payload);
        if (
          typeof conversationId !== "string" ||
          !UUID_PATTERN.test(conversationId)
        ) {
          throw chatModel.createChatError(
            400,
            "INVALID_ID",
            "ID phòng chat không hợp lệ",
          );
        }
        const conversation = await chatModel.getConversationForUser(
          conversationId,
          userId,
        );
        await socket.join(conversationRoom(conversationId));
        const readMessages = await chatModel.markMessagesRead(
          conversationId,
          userId,
        );
        try {
          await notificationModel.clearChatDigest(userId, conversationId);
        } catch (error) {
          console.error("CHAT DIGEST READ ERROR:", error);
        }
        if (readMessages.length) {
          io.to(conversationRoom(conversationId)).emit("chat:messages_read", {
            readerId: userId,
            messages: readMessages,
          });
        }
        const result = {
          success: true,
          data: {
            conversationId,
            status: conversation.status,
          },
        };
        acknowledge(socket, callback, result);
        socket.emit("chat:joined", result.data);
      } catch (error) {
        acknowledge(socket, callback, errorPayload(error, "JOIN"));
      }
    });

    socket.on("chat:leave", async (payload, callback) => {
      const conversationId = getConversationId(payload);
      if (
        typeof conversationId !== "string" ||
        !UUID_PATTERN.test(conversationId)
      ) {
        return acknowledge(
          socket,
          callback,
          errorPayload(
            chatModel.createChatError(
              400,
              "INVALID_ID",
              "ID phòng chat không hợp lệ",
            ),
            "LEAVE",
          ),
        );
      }
      await socket.leave(conversationRoom(conversationId));
      acknowledge(socket, callback, { success: true });
    });

    socket.on("chat:send", async (payload, callback) => {
      try {
        const conversationId = getConversationId(payload);
        if (
          typeof conversationId !== "string" ||
          !UUID_PATTERN.test(conversationId)
        ) {
          throw chatModel.createChatError(
            400,
            "INVALID_ID",
            "ID phòng chat không hợp lệ",
          );
        }
        const normalized = normalizeMessage(payload);
        const message = await chatModel.createMessage({
          conversationId,
          senderId: userId,
          ...normalized,
        });
        const conversation = await chatModel.getConversationForUser(
          conversationId,
          userId,
        );
        const recipientId =
          conversation.owner_id === userId
            ? conversation.collector_id
            : conversation.owner_id;
        io.to(conversationRoom(conversationId)).emit("chat:message", message);
        try {
          const roomSockets = await io
            .in(conversationRoom(conversationId))
            .fetchSockets();
          if (
            roomSockets.some(
              (roomSocket) => roomSocket.data.userId === recipientId,
            )
          ) {
            const readMessages = await chatModel.markMessagesRead(
              conversationId,
              recipientId,
            );
            if (readMessages.length) {
              io.to(conversationRoom(conversationId)).emit("chat:messages_read", {
                readerId: recipientId,
                messages: readMessages,
              });
            }
          }
        } catch (error) {
          console.error("CHAT AUTO READ ERROR:", error);
        }
        try {
          await syncChatDigest(conversation, recipientId);
        } catch (error) {
          console.error("CHAT MESSAGE NOTIFICATION ERROR:", error);
        }
        acknowledge(socket, callback, { success: true, data: message });
      } catch (error) {
        acknowledge(socket, callback, errorPayload(error, "SEND"));
      }
    });

    socket.on("chat:revoke", async (payload, callback) => {
      try {
        const conversationId = getConversationId(payload);
        const messageId = payload?.messageId || payload?.message_id;
        if (
          typeof conversationId !== "string" ||
          !UUID_PATTERN.test(conversationId) ||
          typeof messageId !== "string" ||
          !UUID_PATTERN.test(messageId)
        ) {
          throw chatModel.createChatError(
            400,
            "INVALID_ID",
            "ID tin nhắn hoặc phòng chat không hợp lệ",
          );
        }
        const message = await chatModel.revokeMessage(
          conversationId,
          messageId,
          userId,
        );
        io.to(conversationRoom(conversationId)).emit(
          "chat:message_revoked",
          message,
        );
        acknowledge(socket, callback, { success: true, data: message });
      } catch (error) {
        acknowledge(socket, callback, errorPayload(error, "REVOKE"));
      }
    });
  });
};

const emitConversationCreated = (io, conversation, ownerId, collectorId) => {
  if (!io) return;
  const event = {
    conversationId: conversation.id,
    offerId: conversation.offer_id,
    status: conversation.status,
    createdAt: conversation.created_at,
  };
  for (const userId of new Set([ownerId, collectorId])) {
    io.to(userRoom(userId)).emit("chat:conversation_created", event);
  }
};

const emitConversationsClosed = (io, conversationIds, reason) => {
  if (!io) return;
  for (const conversationId of conversationIds) {
    io.to(conversationRoom(conversationId)).emit("chat:closed", {
      conversationId,
      status: "closed",
      reason,
    });
  }
};

module.exports = {
  buildMessageNotification,
  emitConversationCreated,
  emitConversationsClosed,
  normalizeMessage,
  registerChatSocket,
};
