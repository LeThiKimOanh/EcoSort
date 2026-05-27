const express = require("express");
const { authRequired } = require("../middleware/auth.middleware");
const collectorController = require("../controllers/collector.controller");
const revokeController = require("../controllers/collector_revoke.controller");

const router = express.Router();

router.post("/request", authRequired, collectorController.submitRequest);
router.get("/my-application", authRequired, collectorController.getMyLatest);

// Yêu cầu hủy tư cách (collector tự gửi)
router.post("/revoke-request", authRequired, revokeController.submitRequest);
router.get("/my-revoke-request", authRequired, revokeController.getMyRequest);

module.exports = router;
