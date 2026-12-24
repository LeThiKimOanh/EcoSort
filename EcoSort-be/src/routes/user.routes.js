const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const { adminJwtRequired } = require("../middleware/admin.middleware");

router.get("/all", adminJwtRequired, userController.getAllUsers);
router.get("/:id", adminJwtRequired, userController.getUserById);
router.put("/:id", adminJwtRequired, userController.updateUser);
router.delete("/:id", adminJwtRequired, userController.deleteUser);

module.exports = router;
