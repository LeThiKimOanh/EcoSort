const express = require("express");
const { authRequired } = require("../middleware/auth.middleware");
const collectorController = require("../controllers/collector.controller");

const router = express.Router();

router.post("/request", authRequired, collectorController.submitRequest);
router.get("/my-application", authRequired, collectorController.getMyLatest);

module.exports = router;
