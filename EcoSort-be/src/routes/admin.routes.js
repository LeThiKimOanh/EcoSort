const express = require("express");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const adminCollectorController = require("../controllers/admin_collector.controller");
const adminTransactionController = require("../controllers/admin_transaction.controller");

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

module.exports = router;
