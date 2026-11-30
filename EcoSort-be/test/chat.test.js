const assert = require("node:assert/strict");
const test = require("node:test");

const {
  assertCanCreateConversation,
  assertCanSend,
} = require("../src/models/chat.model");
const {
  buildMessageNotification,
  normalizeMessage,
} = require("../src/socket/chat.socket");

test("normalizes text chat messages and rejects empty content", () => {
  assert.deepEqual(normalizeMessage({ message: "Hello" }), {
    message: "Hello",
    messageType: "text",
    imageUrl: null,
    cloudinaryPublicId: null,
    locationLatitude: null,
    locationLongitude: null,
  });
  assert.throws(
    () => normalizeMessage({ message: "   " }),
    { code: "EMPTY_MESSAGE" },
  );
});

test("accepts only HTTPS Cloudinary images", () => {
  assert.deepEqual(
    normalizeMessage({
      messageType: "image",
      imageUrl: "https://res.cloudinary.com/demo/image/upload/photo.jpg",
      cloudinaryPublicId: "chat/photo",
    }),
    {
      message: null,
      messageType: "image",
      imageUrl: "https://res.cloudinary.com/demo/image/upload/photo.jpg",
      cloudinaryPublicId: "chat/photo",
      locationLatitude: null,
      locationLongitude: null,
    },
  );
  assert.throws(
    () =>
      normalizeMessage({
        messageType: "image",
        imageUrl: "https://example.com/photo.jpg",
        cloudinaryPublicId: "photo",
      }),
    { code: "INVALID_CHAT_IMAGE" },
  );
});

test("validates and normalizes shared locations", () => {
  assert.deepEqual(
    normalizeMessage({
      messageType: "location",
      locationLatitude: 10.77,
      locationLongitude: 106.69,
    }),
    {
      message: "Vị trí được chia sẻ",
      messageType: "location",
      imageUrl: null,
      cloudinaryPublicId: null,
      locationLatitude: 10.77,
      locationLongitude: 106.69,
    },
  );
  assert.throws(
    () =>
      normalizeMessage({
        messageType: "location",
        locationLatitude: 91,
        locationLongitude: 106.69,
      }),
    { code: "INVALID_CHAT_LOCATION" },
  );
  assert.throws(
    () =>
      normalizeMessage({
        messageType: "location",
        locationLatitude: "",
        locationLongitude: 106.69,
      }),
    { code: "INVALID_CHAT_LOCATION" },
  );
});

test("allows sending only while the accepted collection is active", () => {
  assert.doesNotThrow(() =>
    assertCanSend({
      status: "active",
      offer_status: "accepted",
      collector_id: "collector-id",
      assigned_collector_id: "collector-id",
      post_status: "COLLECTING",
    }),
  );
  assert.throws(
    () =>
      assertCanSend({
        status: "closed",
        offer_status: "accepted",
        collector_id: "collector-id",
        assigned_collector_id: "collector-id",
        post_status: "COMPLETED",
      }),
    { code: "CHAT_CLOSED" },
  );
  assert.throws(
    () =>
      assertCanSend({
        status: "active",
        offer_status: "accepted",
        collector_id: "different-collector",
        assigned_collector_id: "collector-id",
        post_status: "COLLECTING",
      }),
    { code: "CHAT_CLOSED" },
  );
});

test("allows creating a missing room only for an accepted active collection", () => {
  assert.doesNotThrow(() =>
    assertCanCreateConversation({
      offer_status: "accepted",
      collector_id: "collector-id",
      assigned_collector_id: "collector-id",
      post_status: "COLLECTING",
    }),
  );
  assert.throws(
    () =>
      assertCanCreateConversation({
        offer_status: "accepted",
        collector_id: "collector-id",
        assigned_collector_id: "collector-id",
        post_status: "COMPLETED",
      }),
    { code: "CHAT_NOT_AVAILABLE" },
  );
});

test("includes the order and chat route in incoming message notifications", () => {
  const notification = buildMessageNotification(
    {
      id: "conversation-id",
      offer_id: "offer-id",
      post_id: "post-id",
      post_title: "Thu gom chai nhựa",
    },
    { message: "Tôi đang đến", message_type: "text" },
    "recipient-id",
  );
  assert.equal(notification.user_id, "recipient-id");
  assert.equal(notification.title, "Tin nhắn mới · Thu gom chai nhựa");
  assert.equal(notification.body, "Bạn nhận được tin nhắn mới trong đơn này.");
  assert.deepEqual(notification.metadata, {
    action: "view_chat",
    conversationId: "conversation-id",
    offerId: "offer-id",
    postId: "post-id",
    postTitle: "Thu gom chai nhựa",
  });
  assert.equal(
    buildMessageNotification(
      { post_title: "Thu gom chai nhựa" },
      { message: null, message_type: "image" },
      "recipient-id",
    ).body,
    "Bạn nhận được tin nhắn hình ảnh mới trong đơn này.",
  );
  assert.equal(
    buildMessageNotification(
      { post_title: "Thu gom chai nhựa" },
      { message: "Vị trí được chia sẻ", message_type: "location" },
      "recipient-id",
    ).body,
    "Bạn nhận được vị trí mới trong đơn này.",
  );
});
