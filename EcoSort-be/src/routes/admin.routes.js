const express = require("express");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const adminCollectorController = require("../controllers/admin_collector.controller");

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

module.exports = router;
