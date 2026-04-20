const express = require("express");
const app = express();
require("dotenv").config();

const cors = require("cors");

app.use(cors());

app.use(express.json());

const authRoutes = require("./src/routes/auth.routes");
const userRoutes = require("./src/routes/user.routes");
const wasteRoutes = require("./src/routes/waste.routes");

app.use("/api/auth", authRoutes);
app.use("/api/profile", userRoutes);
app.use("/api/waste", wasteRoutes);

module.exports = app;
