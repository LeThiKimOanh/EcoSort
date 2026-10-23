const express = require("express");

const { authRequired } = require("../middleware/auth.middleware");
const { adminJwtRequired } = require("../middleware/admin.middleware");
const controller = require("../controllers/collectionPoint.controller");

/** /api/collection-points — dành cho ứng dụng (cần đăng nhập). */
const publicRouter = express.Router();
publicRouter.get("/nearby", authRequired, controller.getNearby);

/** /api/admin/collection-points — dành cho trang admin web. */
const adminRouter = express.Router();
adminRouter.get("/", adminJwtRequired, controller.adminList);
adminRouter.post("/", adminJwtRequired, controller.adminCreate);
adminRouter.put("/:id", adminJwtRequired, controller.adminUpdate);
adminRouter.delete("/:id", adminJwtRequired, controller.adminRemove);

module.exports = { publicRouter, adminRouter };
