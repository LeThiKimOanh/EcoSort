const path = require("path");
const express = require("express");
const cors = require("cors");

require("dotenv").config();

const profileRoutes = require("./src/routes/profile.routes");
const notificationRoutes = require("./src/routes/notification.routes");
const userRoutes = require("./src/routes/user.routes"); // OK

const authRoutes = require("./src/routes/auth.routes");
const wasteRoutes = require("./src/routes/waste.routes");
const scanRoutes = require("./src/routes/scan.routes");

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/user", userRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/waste", wasteRoutes);
app.use("/api/scan", scanRoutes);

module.exports = app;
