const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");

// GET ALL USERS
router.get("/all", userController.getAllUsers);

// UPDATE USER
router.put("/:id", userController.updateUser);

// DELETE USER
router.delete("/:id", userController.deleteUser);

module.exports = router;