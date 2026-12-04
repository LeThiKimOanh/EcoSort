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
      post_id: "abcd1234-0000-0000-0000-000000000000",
      post_title: "Thu gom chai nhựa",
      owner_id: "recipient-id",
      collector_name: "Nguyen Van B",
      owner_name: "Cuong Quoc",
    },
    "recipient-id",
    2,
  );
  assert.equal(notification.user_id, "recipient-id");
  assert.equal(notification.title, "Tin nhắn chưa đọc");
  assert.equal(
    notification.body,
    "Bạn có +2 tin nhắn mới từ người thu gom Nguyen Van B chưa đọc. Mã đơn ABCD1234.",
  );
  assert.equal(notification.metadata.action, "view_chat");
  assert.equal(notification.metadata.conversationId, "conversation-id");
  assert.equal(notification.metadata.unreadCount, 2);
  assert.equal(
    buildMessageNotification(
      {
        id: "conversation-id",
        post_id: "abcd1234-0000-0000-0000-000000000000",
        collector_id: "recipient-id",
        owner_name: "Cuong Quoc",
      },
      "recipient-id",
      1,
    ).body,
    "Bạn có +1 tin nhắn mới từ người dân Cuong Quoc chưa đọc. Mã đơn ABCD1234.",
  );
});
