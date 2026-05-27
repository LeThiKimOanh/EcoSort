const express = require("express");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const adminCollectorController = require("../controllers/admin_collector.controller");
const adminTransactionController = require("../controllers/admin_transaction.controller");
const revokeController = require("../controllers/collector_revoke.controller");

const router = express.Router();

router.get("/collector-applications", adminJwtRequired, adminCollectorController.listPending);
router.post(
  "/collector-applications/:id/approve",
  adminJwtRequired,
  adminCollectorController.approve,
);
router.post(
  "/collector-applications/:id/reject",
  adminJwtRequired,
  adminCollectorController.reject,
);
router.get(
  "/collection-transactions",
  adminJwtRequired,
  adminTransactionController.listTransactions,
);
router.patch(
  "/collection-transactions/:id/status",
  adminJwtRequired,
  adminTransactionController.updateTransactionStatus,
);

// Quản lý yêu cầu hủy tư cách (collector tự gửi)
router.get("/collector-revoke-requests", adminJwtRequired, revokeController.listPending);
router.get("/collector-revoke-requests/:id", adminJwtRequired, revokeController.getDetail);
router.post("/collector-revoke-requests/:id/approve", adminJwtRequired, revokeController.approve);
router.post("/collector-revoke-requests/:id/reject", adminJwtRequired, revokeController.reject);

// Danh sách collector hiện tại + revoke trực tiếp
router.get("/collectors", adminJwtRequired, revokeController.listCollectors);
router.post("/collectors/:userId/revoke", adminJwtRequired, revokeController.directRevoke);

module.exports = router;
