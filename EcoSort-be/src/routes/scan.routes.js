// src/routes/scan.routes.js

const express = require("express");
const router = express.Router();

const scanController = require("../controllers/scan.controller");
const { authRequired } = require("../middleware/auth.middleware");

router.post("/", authRequired, scanController.scan);

module.exports = router;
