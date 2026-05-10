const CollectionPostModel = require("../models/admin_collection_post.model");

exports.getAllPosts = async (req, res) => {
  try {
    const data = await CollectionPostModel.getAll(req.query);

    res.json({
      success: true,
      data: data.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.getPostDetail = async (req, res) => {
  try {
    const result = await CollectionPostModel.getById(req.params.id);

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài đăng",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, reject_reason } = req.body;

    const result = await CollectionPostModel.updateStatus(
      req.params.id,
      status,
      reject_reason,
    );

    res.json({
      success: true,
      message: "Cập nhật trạng thái thành công",
      data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.deletePost = async (req, res) => {
  try {
    await CollectionPostModel.delete(req.params.id);

    res.json({
      success: true,
      message: "Xóa bài đăng thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.dashboardStats = async (req, res) => {
  try {
    const result = await CollectionPostModel.getDashboardStats();

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};
