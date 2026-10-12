// src/routes/scan.routes.js

const express = require("express");
const router = express.Router();

const scanController = require("../controllers/scan.controller");
const { authRequired } = require("../middleware/auth.middleware");

router.get("/history", authRequired, scanController.getHistory);
router.delete("/history/:id", authRequired, scanController.deleteHistoryItem);
router.post("/", authRequired, scanController.scan);

module.exports = router;
