const path = require("path");
const express = require("express");
const cors = require("cors");

require("dotenv").config();

const authRoutes = require("./src/routes/auth.routes");
const profileRoutes = require("./src/routes/profile.routes");
const notificationRoutes = require("./src/routes/notification.routes");
const userRoutes = require("./src/routes/user.routes");
const wasteRoutes = require("./src/routes/waste.routes");
const scanRoutes = require("./src/routes/scan.routes");
const wasteActionRoutes = require("./src/routes/waste_action.routes");
const collectionPostRoutes = require("./src/routes/collectionPost.routes");
const chatRoutes = require("./src/routes/chat.routes");
const uploadRoutes = require("./src/routes/upload.routes");
const collectorRoutes = require("./src/routes/collector.routes");
const adminRoutes = require("./src/routes/admin.routes");
const adminAuthRoutes = require("./src/routes/admin_auth.routes");
const homeRoutes = require("./src/routes/home.routes");
const adminCollectionPostRoutes = require("./src/routes/adminCollectionPost.routes");
const {
  publicRouter: collectionPointRoutes,
  adminRouter: adminCollectionPointRoutes,
} = require("./src/routes/collectionPoint.routes");

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());

app.get(["/", "/health"], (_req, res) => {
  res.json({ status: "ok", service: "ecosort-be" });
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/** Giao diện HTML admin — mở: http://localhost:PORT/admin/views/portal.html */
const adminStaticRoot = path.join(__dirname, "src/admin");

app.get(["/admin", "/admin/"], (_req, res) => {
  res.redirect(302, "/admin/views/portal.html");
});

app.use("/admin", express.static(adminStaticRoot, {
  maxAge: "1h",
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    if (/\.(html?)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "no-cache");
    } else {
      res.setHeader("Cache-Control", "public, max-age=3600, must-revalidate");
    }
  },
}));

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/user", userRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/waste", wasteRoutes);
app.use("/api/scan", scanRoutes);
app.use("/api/waste-action", wasteActionRoutes);
app.use("/api/collection-posts", collectionPostRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/collector", collectorRoutes);
app.use("/api/admin-auth", adminAuthRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/home", homeRoutes);
app.use("/api/admin/collection-posts", adminCollectionPostRoutes);
app.use("/api/collection-points", collectionPointRoutes);
app.use("/api/admin/collection-points", adminCollectionPointRoutes);

module.exports = app;
