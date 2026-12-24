const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const wasteController = require("../controllers/waste.controller");
const scrapMaterialController = require("../controllers/scrapMaterial.controller");
const { adminJwtRequired } = require("../middleware/admin.middleware");

router.get("/prices", scrapMaterialController.listPublicPrices);
router.get("/recyclable", wasteController.getRecyclableWaste);
router.get("/categories", wasteController.getAllWasteCategories);
router.post(
  "/items",
  adminJwtRequired,
  upload.single("image"),
  wasteController.createWasteItem,
);
router.put(
  "/items/:id",
  adminJwtRequired,
  upload.single("image"),
  wasteController.updateWasteItem,
);
router.delete("/items/:id", adminJwtRequired, wasteController.deleteWasteItem);
router.put(
  "/categories/:id",
  adminJwtRequired,
  wasteController.updateWasteCategory,
);
router.delete(
  "/categories/:id",
  adminJwtRequired,
  wasteController.deleteWasteCategory,
);

module.exports = router;
