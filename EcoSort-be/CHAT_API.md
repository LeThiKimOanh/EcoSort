# Chat backend API

Chat conversations are created in the same database transaction that accepts
a collection offer. The offer owner and accepted collector are the only users
who can list, read, join, or send messages in that conversation.
The `chat_conversations` and `chat_messages` tables must exist before an offer
can be accepted; the schema is in `../Database/chatdb.sql`.
For an existing chat database, apply `../Database/migrate_chat_features.sql`
before deploying the location, read-receipt, and recall updates.

## HTTP

Chat endpoints require `Authorization: Bearer <JWT>`. The image uploader also
requires an authenticated request.

- `GET /api/chats` returns the signed-in user's conversations, order details,
  and `unread_count` for each room.
- `POST /api/chats/ensure` with `{ "postId": "<collection post UUID>" }`
  returns the existing conversation or creates one for an accepted, active
  collection. Only the post owner and accepted collector can use it. This also
  restores rooms for active orders accepted before chat was deployed.
- `GET /api/chats/:conversationId/messages?limit=30&offset=0` returns message
  history in chronological order, order/participant details, unread count, and
  pagination metadata. Closed conversations remain readable. Each message
  includes `read_at`, `recalled_at`, and optional shared coordinates.
- Incoming messages create a `chat_message` notification for the other
  participant. The notification title includes the collection post title and
  its metadata opens that conversation from the in-app notifications screen.
- `POST /api/upload/image` can be used to upload an image before sending it.
  The response includes `imageUrl` and `publicId`; pass both in an image
  message. The uploader keeps returning `imageUrl` for existing clients.

## Socket.IO

Connect using the same API host and pass the access token:

```js
io(apiUrl, { auth: { token: accessToken } });
```

Events:

- `chat:join` with `{ conversationId }` joins a conversation after verifying
  membership. The acknowledgement returns `{ success, data }`.
- `chat:leave` with `{ conversationId }` leaves the joined room.
- `chat:send` with `{ conversationId, message, messageType: "text" }` sends
  text; `messageType: "image"` with `imageUrl` and `cloudinaryPublicId` sends a
  Cloudinary image; `messageType: "location"` with `locationLatitude` and
  `locationLongitude` shares a location. Messages are persisted before being
  broadcast as `chat:message`.
- `chat:join` marks incoming messages as read and broadcasts
  `chat:messages_read`. A participant can emit `chat:revoke` with a
  `messageId` to retract their own message; the room receives
  `chat:message_revoked`.
- `chat:conversation_created` is sent to both participants after an offer is
  accepted.
- `chat:closed` is broadcast when the transaction is completed or canceled.
  Closed rooms reject sends but retain messages and images for history.

The Socket.IO acknowledgement for a send returns `{ success, data }` or
`{ success: false, code, message }`.

## Admin read-only API

The admin portal uses the admin JWT and exposes read-only chat inspection:

- `GET /api/admin/chats?search=&status=active&limit=30&offset=0` searches room
  and offer IDs, participant names, and filters `active`/`closed`.
- `GET /api/admin/chats/:conversationId` returns participant, transaction, and
  room details.
- `GET /api/admin/chats/:conversationId/messages?limit=50&offset=0` returns
  paginated message history, including image URLs and sender details.

No admin endpoint is provided to send, delete, or reopen a conversation.
