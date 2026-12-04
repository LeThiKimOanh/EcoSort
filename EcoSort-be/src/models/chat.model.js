const pool = require("../config/db");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createChatError = (status, code, message) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

const assertUuid = (value) => {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw createChatError(400, "INVALID_ID", "ID phòng chat không hợp lệ");
  }
};

const getConversationForUser = async (
  conversationId,
  userId,
  db = pool,
  lock = false,
) => {
  assertUuid(conversationId);
  const result = await db.query(
    `
      SELECT c.id,
             c.offer_id,
             c.status,
             c.created_at,
             c.closed_at,
             o.status AS offer_status,
             o.collector_id,
             cp.collector_id AS assigned_collector_id,
             cp.user_id AS owner_id,
             cp.id AS post_id,
             cp.title AS post_title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             owner.full_name AS owner_name,
             COALESCE(cp.contact_phone, owner.phone) AS owner_phone,
             collector.full_name AS collector_name,
             collector.phone AS collector_phone,
             CASE WHEN cp.user_id = $2::uuid THEN 'owner' ELSE 'collector' END
               AS viewer_role,
             (
               SELECT COUNT(*)::int
               FROM chat_messages unread
               WHERE unread.conversation_id = c.id
                 AND unread.sender_id <> $2::uuid
                 AND unread.read_at IS NULL
                 AND unread.recalled_at IS NULL
             ) AS unread_count,
             COALESCE(
               to_jsonb(cp)->>'collection_status',
               to_jsonb(cp)->>'status'
             ) AS post_status
      FROM chat_conversations c
      JOIN collection_post_offers o ON o.id = c.offer_id
      JOIN collection_posts cp ON cp.id = o.post_id
      JOIN users owner ON owner.id = cp.user_id
      JOIN users collector ON collector.id = o.collector_id
      WHERE c.id = $1::uuid
      ${lock ? "FOR UPDATE OF c" : ""}
    `,
    [conversationId, userId],
  );
  const conversation = result.rows[0];
  if (!conversation) {
    throw createChatError(404, "CHAT_NOT_FOUND", "Không tìm thấy phòng chat");
  }
  if (
    conversation.owner_id !== userId &&
    conversation.collector_id !== userId
  ) {
    throw createChatError(
      403,
      "CHAT_FORBIDDEN",
      "Bạn không có quyền truy cập phòng chat này",
    );
  }
  return conversation;
};

const canUseLiveChat = (conversation) => {
  const postStatus = String(conversation.post_status || "").toUpperCase();
  const offerStatus = String(conversation.offer_status || "").toLowerCase();
  return (
    offerStatus === "accepted" &&
    conversation.assigned_collector_id === conversation.collector_id &&
    ["COLLECTING", "ASSIGNED"].includes(postStatus)
  );
};

const assertCanSend = (conversation) => {
  if (conversation.status === "active" && canUseLiveChat(conversation)) return;
  throw createChatError(
    409,
    "CHAT_CLOSED",
    "Giao dịch đã kết thúc, phòng chat chỉ còn xem được lịch sử",
  );
};

const assertCanCreateConversation = (conversation) => {
  if (canUseLiveChat(conversation)) return;
  throw createChatError(
    409,
    "CHAT_NOT_AVAILABLE",
    "Chỉ có thể mở chat khi đơn đã được chấp nhận và đang thu gom",
  );
};

const ensureConversationForPost = async (postId, userId) => {
  assertUuid(postId);
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    const result = await client.query(
      `
        SELECT o.id AS offer_id,
               o.status AS offer_status,
               o.collector_id,
               cp.collector_id AS assigned_collector_id,
               cp.user_id AS owner_id,
               cp.id AS post_id,
               cp.title AS post_title,
               cp.waste_type,
               cp.quantity_value,
               cp.quantity_unit,
               owner.full_name AS owner_name,
               COALESCE(cp.contact_phone, owner.phone) AS owner_phone,
               collector.full_name AS collector_name,
               collector.phone AS collector_phone,
               CASE WHEN cp.user_id = $2::uuid THEN 'owner' ELSE 'collector' END
                 AS viewer_role,
               COALESCE((
                 SELECT COUNT(*)::int
                 FROM chat_messages unread
                 WHERE unread.conversation_id = c.id
                   AND unread.sender_id <> $2::uuid
                   AND unread.read_at IS NULL
                   AND unread.recalled_at IS NULL
               ), 0) AS unread_count,
               COALESCE(
                 to_jsonb(cp)->>'collection_status',
                 to_jsonb(cp)->>'status'
               ) AS post_status,
               c.id AS conversation_id,
               c.status AS conversation_status,
               c.created_at,
               c.closed_at,
               CASE WHEN cp.user_id = $2::uuid THEN collector.id ELSE owner.id END
                 AS participant_id,
               CASE WHEN cp.user_id = $2::uuid THEN collector.full_name ELSE owner.full_name END
                 AS participant_name,
               CASE WHEN cp.user_id = $2::uuid THEN collector.avatar_url ELSE owner.avatar_url END
                 AS participant_avatar_url
        FROM collection_posts cp
        JOIN collection_post_offers o ON o.post_id = cp.id
        JOIN users owner ON owner.id = cp.user_id
        JOIN users collector ON collector.id = o.collector_id
        LEFT JOIN chat_conversations c ON c.offer_id = o.id
        WHERE cp.id = $1::uuid
          AND (cp.user_id = $2::uuid OR o.collector_id = $2::uuid)
        ORDER BY CASE
                   WHEN o.status = 'accepted' AND c.status = 'active' THEN 0
                   WHEN o.status = 'accepted' AND c.id IS NULL THEN 1
                   WHEN c.id IS NOT NULL THEN 2
                   ELSE 3
                 END,
                 o.updated_at DESC,
                 o.created_at DESC
        LIMIT 1
        FOR UPDATE OF cp, o
      `,
      [postId, userId],
    );
    const order = result.rows[0];
    if (!order) {
      throw createChatError(
        404,
        "CHAT_NOT_FOUND",
        "Không tìm thấy đơn thu gom đã được chấp nhận",
      );
    }

    let conversationId = order.conversation_id;
    if (!conversationId) {
      assertCanCreateConversation(order);
      await client.query(
        `
          INSERT INTO chat_conversations (offer_id)
          VALUES ($1::uuid)
          ON CONFLICT (offer_id) DO NOTHING
        `,
        [order.offer_id],
      );
      const created = await client.query(
        `
          SELECT id, status, created_at, closed_at
          FROM chat_conversations
          WHERE offer_id = $1::uuid
        `,
        [order.offer_id],
      );
      const conversation = created.rows[0];
      if (!conversation) {
        throw createChatError(
          500,
          "CHAT_CREATE_FAILED",
          "Không thể mở phòng chat cho đơn này",
        );
      }
      conversationId = conversation.id;
      order.conversation_status = conversation.status;
      order.created_at = conversation.created_at;
      order.closed_at = conversation.closed_at;
    }

    await client.query("COMMIT");
    transactionOpen = false;
    return {
      conversation_id: conversationId,
      offer_id: order.offer_id,
      status: order.conversation_status,
      created_at: order.created_at,
      closed_at: order.closed_at,
      post_id: order.post_id,
      post_title: order.post_title,
      waste_type: order.waste_type,
      quantity_value: order.quantity_value,
      quantity_unit: order.quantity_unit,
      owner_name: order.owner_name,
      owner_phone: order.owner_phone,
      collector_name: order.collector_name,
      collector_phone: order.collector_phone,
      viewer_role: order.viewer_role,
      unread_count: order.unread_count || 0,
      participant_id: order.participant_id,
      participant_name: order.participant_name,
      participant_avatar_url: order.participant_avatar_url,
    };
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const listConversationsForUser = async (userId) => {
  const result = await pool.query(
    `
      SELECT c.id AS conversation_id,
             c.offer_id,
             c.status,
             c.created_at,
             c.closed_at,
             cp.id AS post_id,
             cp.title AS post_title,
             cp.waste_type,
             cp.quantity_value,
             cp.quantity_unit,
             owner.full_name AS owner_name,
             COALESCE(cp.contact_phone, owner.phone) AS owner_phone,
             collector.full_name AS collector_name,
             collector.phone AS collector_phone,
             CASE WHEN cp.user_id = $1::uuid THEN 'owner' ELSE 'collector' END
               AS viewer_role,
             (
               SELECT COUNT(*)::int
               FROM chat_messages unread
               WHERE unread.conversation_id = c.id
                 AND unread.sender_id <> $1::uuid
                 AND unread.read_at IS NULL
                 AND unread.recalled_at IS NULL
             ) AS unread_count,
             CASE WHEN cp.user_id = $1::uuid THEN collector.id ELSE owner.id END
               AS participant_id,
             CASE WHEN cp.user_id = $1::uuid THEN collector.full_name ELSE owner.full_name END
               AS participant_name,
             CASE WHEN cp.user_id = $1::uuid THEN collector.avatar_url ELSE owner.avatar_url END
               AS participant_avatar_url,
             latest.message AS last_message,
             latest.message_type AS last_message_type,
             latest.image_url AS last_image_url,
             latest.sender_id AS last_sender_id,
             latest.created_at AS last_message_at
      FROM chat_conversations c
      JOIN collection_post_offers o ON o.id = c.offer_id
      JOIN collection_posts cp ON cp.id = o.post_id
      JOIN users owner ON owner.id = cp.user_id
      JOIN users collector ON collector.id = o.collector_id
      LEFT JOIN LATERAL (
        SELECT m.message,
               m.message_type,
               m.image_url,
               m.sender_id,
               m.created_at
        FROM chat_messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT 1
      ) latest ON TRUE
      WHERE cp.user_id = $1::uuid OR o.collector_id = $1::uuid
      ORDER BY COALESCE(latest.created_at, c.created_at) DESC, c.id DESC
    `,
    [userId],
  );
  return result.rows;
};

const listMessagesForUser = async (
  conversationId,
  userId,
  { limit = 30, offset = 0 } = {},
) => {
  const conversation = await getConversationForUser(conversationId, userId);
  const result = await pool.query(
    `
      SELECT m.id,
             m.conversation_id,
             m.sender_id,
             sender.full_name AS sender_name,
             sender.avatar_url AS sender_avatar_url,
             m.message,
             m.message_type,
             m.image_url,
             m.cloudinary_public_id,
             m.location_latitude,
             m.location_longitude,
             m.read_at,
             m.recalled_at,
             m.created_at
      FROM chat_messages m
      JOIN users sender ON sender.id = m.sender_id
      WHERE m.conversation_id = $1::uuid
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $2 OFFSET $3
    `,
    [conversationId, limit + 1, offset],
  );
  const hasMore = result.rows.length > limit;
  const messages = result.rows.slice(0, limit).reverse();
  return { conversation, messages, hasMore };
};

const createMessage = async ({
  conversationId,
  senderId,
  message,
  messageType,
  imageUrl,
  cloudinaryPublicId,
  locationLatitude,
  locationLongitude,
}) => {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    const conversation = await getConversationForUser(
      conversationId,
      senderId,
      client,
      true,
    );
    assertCanSend(conversation);
    const result = await client.query(
      `
        INSERT INTO chat_messages (
          conversation_id,
          sender_id,
          message,
          message_type,
          image_url,
          cloudinary_public_id,
          location_latitude,
          location_longitude
        )
        VALUES (
          $1::uuid, $2::uuid, $3::text, $4::varchar, $5::text, $6::text,
          $7::double precision, $8::double precision
        )
        RETURNING id,
                  conversation_id,
                  sender_id,
                  message,
                  message_type,
                  image_url,
                  cloudinary_public_id,
                  location_latitude,
                  location_longitude,
                  read_at,
                  recalled_at,
                  created_at
      `,
      [
        conversationId,
        senderId,
        message,
        messageType,
        imageUrl,
        cloudinaryPublicId,
        locationLatitude,
        locationLongitude,
      ],
    );
    await client.query("COMMIT");
    transactionOpen = false;
    return result.rows[0];
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const countUnreadForUser = async (conversationId, userId) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS c
     FROM chat_messages
     WHERE conversation_id = $1::uuid
       AND sender_id <> $2::uuid
       AND read_at IS NULL
       AND recalled_at IS NULL`,
    [conversationId, userId],
  );
  return result.rows[0]?.c || 0;
};

const countUnreadByPost = async (userId) => {
  const result = await pool.query(
    `SELECT cp.id AS post_id, COUNT(*)::int AS unread_count
     FROM chat_messages m
     JOIN chat_conversations c ON c.id = m.conversation_id
     JOIN collection_post_offers o ON o.id = c.offer_id
     JOIN collection_posts cp ON cp.id = o.post_id
     WHERE m.sender_id <> $1::uuid
       AND m.read_at IS NULL
       AND m.recalled_at IS NULL
       AND (cp.user_id = $1::uuid OR o.collector_id = $1::uuid)
     GROUP BY cp.id`,
    [userId],
  );
  return result.rows;
};

const markMessagesRead = async (conversationId, userId) => {
  const result = await pool.query(
    `
      UPDATE chat_messages
      SET read_at = NOW()
      WHERE conversation_id = $1::uuid
        AND sender_id <> $2::uuid
        AND read_at IS NULL
      RETURNING id, read_at
    `,
    [conversationId, userId],
  );
  return result.rows;
};

const revokeMessage = async (conversationId, messageId, userId) => {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    await getConversationForUser(conversationId, userId, client, true);
    const result = await client.query(
      `
        UPDATE chat_messages
        SET message = 'Tin nhắn đã được thu hồi',
            message_type = 'text',
            image_url = NULL,
            cloudinary_public_id = NULL,
            location_latitude = NULL,
            location_longitude = NULL,
            recalled_at = NOW()
        WHERE id = $1::uuid
          AND conversation_id = $2::uuid
          AND sender_id = $3::uuid
          AND recalled_at IS NULL
        RETURNING id,
                  conversation_id,
                  sender_id,
                  message,
                  message_type,
                  image_url,
                  cloudinary_public_id,
                  location_latitude,
                  location_longitude,
                  read_at,
                  recalled_at,
                  created_at
      `,
      [messageId, conversationId, userId],
    );
    if (!result.rows[0]) {
      throw createChatError(
        404,
        "MESSAGE_NOT_FOUND",
        "Không tìm thấy tin nhắn có thể thu hồi",
      );
    }
    await client.query("COMMIT");
    transactionOpen = false;
    return result.rows[0];
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const closeConversationsForPost = async (client, postId) => {
  const result = await client.query(
    `
      UPDATE chat_conversations c
      SET status = 'closed',
          closed_at = COALESCE(c.closed_at, NOW())
      FROM collection_post_offers o
      WHERE c.offer_id = o.id
        AND o.post_id = $1::uuid
        AND c.status = 'active'
      RETURNING c.id
    `,
    [postId],
  );
  return result.rows.map((row) => row.id);
};

module.exports = {
  assertCanCreateConversation,
  assertCanSend,
  closeConversationsForPost,
  countUnreadByPost,
  countUnreadForUser,
  createChatError,
  createMessage,
  ensureConversationForPost,
  getConversationForUser,
  listConversationsForUser,
  listMessagesForUser,
  markMessagesRead,
  revokeMessage,
};
