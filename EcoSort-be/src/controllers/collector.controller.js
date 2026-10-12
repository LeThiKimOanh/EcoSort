const collectorService = require("../services/collector.service");
const collectorAppModel = require("../models/collector_application.model");
const profileService = require("../services/profile.service");

const publicBaseUrl = (req) => {
  const fromEnv = (process.env.PUBLIC_BASE_URL || "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  const host =
    req?.headers?.["x-forwarded-host"]?.split(",")[0]?.trim() ||
    req?.headers?.host;
  if (host) {
    let proto = req.headers?.["x-forwarded-proto"]?.split(",")[0]?.trim();
    if (!proto) proto = req.secure ? "https" : "http";
    return `${proto}://${host}`.replace(/\/$/, "");
  }
  return `http://127.0.0.1:${process.env.PORT || 3000}`.replace(/\/$/, "");
};

const submitRequest = async (req, res) => {
  try {
    await collectorService.submitCollectorRequest(req.user.id, req.body || {});
    const profile = await profileService.getProfile(req.user.id, publicBaseUrl(req));
    res.status(201).json({ profile, message: "Đã gửi đơn đăng ký thành công" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getMyLatest = async (req, res) => {
  try {
    const application = await collectorService.getMyLatestApplication(req.user.id);
    res.json({ application });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  submitRequest,
  getMyLatest,
};
