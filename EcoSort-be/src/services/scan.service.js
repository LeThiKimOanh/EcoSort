// src/services/scan.service.js

const scanModel = require("../models/scan.model");

const handleScan = async ({ userId, imageUrl, prediction, confidence }) => {
  // 1. tìm item
  const item = await scanModel.findItemByLabel(prediction);

  if (!item) {
    throw new Error("Item not found");
  }

  // 2. tìm category
  const category = await scanModel.findCategoryById(item.category_id);

  // 3. lưu history
  await scanModel.createScanHistory(
    userId,
    imageUrl,
    prediction,
    confidence,
    item.id,
  );

  // 4. return data cho FE
  return {
    prediction,
    confidence,
    item,
    category,
  };
};

module.exports = {
  handleScan,
};
