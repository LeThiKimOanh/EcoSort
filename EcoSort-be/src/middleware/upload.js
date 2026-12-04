// middleware/upload.js
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    return {
      folder: `waste/${req.params.itemId || req.params.id || "items"}`,
      resource_type: "image",
    };
  },
});

const upload = multer({ storage });

module.exports = upload;
