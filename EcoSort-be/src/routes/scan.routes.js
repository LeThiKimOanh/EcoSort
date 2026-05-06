// src/routes/scan.routes.js

const express = require("express");
const router = express.Router();

const scanController = require("../controllers/scan.controller");

router.post("/", scanController.scan);

module.exports = router;
