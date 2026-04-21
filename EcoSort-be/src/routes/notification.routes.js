const express = require("express");
const { authRequired } = require("../middleware/auth.middleware");
const notificationController = require("../controllers/notification.controller");

const router = express.Router();

router.get("/", authRequired, notificationController.list);
router.get("/unread-count", authRequired, notificationController.unreadCount);
router.post("/read-all", authRequired, notificationController.markAllRead);
router.post("/delete-many", authRequired, notificationController.removeMany);
router.delete("/:id", authRequired, notificationController.remove);
router.patch("/:id/read", authRequired, notificationController.markRead);

module.exports = router;
