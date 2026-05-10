const homeModel = require("../models/home.model");

exports.getHomeData = async (req, res) => {
  try {
    const userId = req.user.id;

    const homeData = await homeModel.getHomeData(userId);

    res.json({
      success: true,

      data: homeData,
    });
  } catch (err) {
    console.error("HOME ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
