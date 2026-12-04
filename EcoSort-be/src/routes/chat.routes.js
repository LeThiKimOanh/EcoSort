const express = require("express");
const { authRequired } = require("../middleware/auth.middleware");
const chatController = require("../controllers/chat.controller");

const router = express.Router();

router.use(authRequired);
router.get("/", chatController.listConversations);
router.get("/unread-counts", chatController.unreadCounts);
router.post("/ensure", chatController.ensureConversation);
router.get("/:conversationId/messages", chatController.listMessages);

module.exports = router;
