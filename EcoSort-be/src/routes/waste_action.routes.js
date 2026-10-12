const express = require("express");
const router = express.Router();

const wasteController = require("../controllers/waste_action.controller");
const { authRequired } = require("../middleware/auth.middleware");

router.post("/bin", authRequired, wasteController.binWaste);

router.post("/post", authRequired, wasteController.createPost);

module.exports = router;
