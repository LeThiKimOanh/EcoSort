const express = require("express");

const router = express.Router();

const homeController = require("../controllers/home.controller");

const { authRequired } = require("../middleware/auth.middleware");

router.get("/", authRequired, homeController.getHomeData);

module.exports = router;
