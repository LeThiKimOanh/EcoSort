const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const wasteController = require("../controllers/waste.controller");
const scrapMaterialController = require("../controllers/scrapMaterial.controller");

router.get("/prices", scrapMaterialController.listPublicPrices);
router.get("/recyclable", wasteController.getRecyclableWaste);
router.get("/categories", wasteController.getAllWasteCategories);
router.post("/items", upload.single("image"), wasteController.createWasteItem);
router.put(
  "/items/:id",
  upload.single("image"),
  wasteController.updateWasteItem,
);
router.delete("/items/:id", wasteController.deleteWasteItem);

module.exports = router;
