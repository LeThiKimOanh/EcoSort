const collectionPostModel = require("../models/collectionPost.model");

exports.createPost = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      scanId,

      title,

      caption,

      description,

      wasteType,

      quantityValue,

      quantityUnit,

      imageUrl,

      images,

      address,

      currentLocationName,

      latitude,

      longitude,

      startDate,

      endDate,

      pickupDate,

      pickupTimeFrom,

      pickupTimeTo,

      contactPhone,

      ecoPoints,
    } = req.body;

    if (!title || !wasteType || !address) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const post = await collectionPostModel.createPost({
      userId,

      scanId,

      title,

      caption,

      description,

      wasteType,

      quantityValue,

      quantityUnit,

      imageUrl,

      images,

      address,

      currentLocationName,

      latitude,

      longitude,

      startDate,

      endDate,

      pickupDate,

      pickupTimeFrom,

      pickupTimeTo,

      contactPhone,

      ecoPoints,
    });

    res.status(201).json({
      success: true,

      data: post,
    });
  } catch (err) {
    console.error("CREATE POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

exports.getAllPosts = async (req, res) => {
  try {
    const posts = await collectionPostModel.getAllPosts();

    res.json({
      success: true,

      data: posts,
    });
  } catch (err) {
    console.error("GET POSTS ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

exports.getPostById = async (req, res) => {
  try {
    const post = await collectionPostModel.getPostById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    res.json({
      success: true,

      data: post,
    });
  } catch (err) {
    console.error("GET POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

exports.getMyPosts = async (req, res) => {
  try {
    const userId = req.user.id;

    const posts = await collectionPostModel.getMyPosts(userId);

    res.json({
      success: true,

      data: posts,
    });
  } catch (err) {
    console.error("GET MY POSTS ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

/* =========================
   COMMENT POST
========================= */
exports.commentPost = async (req, res) => {
  try {
    const { id } = req.params;

    const userId = req.user.id;

    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        message: "Content is required",
      });
    }

    const comment = await collectionPostModel.createComment(
      id,
      userId,
      content,
    );

    res.json({
      success: true,

      data: comment,
    });
  } catch (err) {
    console.error("COMMENT POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
exports.getComments = async (req, res) => {
  try {
    const { id } = req.params;

    const comments = await collectionPostModel.getComments(id);

    res.json({
      success: true,

      data: comments,
    });
  } catch (err) {
    console.error("GET COMMENTS ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
/* =========================
   SHARE POST
========================= */
exports.sharePost = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await collectionPostModel.sharePost(id);

    res.json({
      success: true,

      sharesCount: result.shares_count,
    });
  } catch (err) {
    console.error("SHARE POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
exports.likePost = async (req, res) => {
  try {
    const { id } = req.params;

    const userId = req.user.id;

    const result = await collectionPostModel.toggleLikePost(id, userId);

    res.json({
      success: true,

      liked: result.liked,
    });
  } catch (err) {
    console.error("LIKE POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
exports.approvePost = async (req, res) => {
  try {
    const post = await collectionPostModel.approvePost(req.params.id);

    res.json({
      success: true,
      data: post,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
exports.rejectPost = async (req, res) => {
  try {
    const post = await collectionPostModel.rejectPost(req.params.id);

    res.json({
      success: true,
      data: post,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
exports.deletePost = async (req, res) => {
  try {
    await collectionPostModel.deletePost(req.params.id);

    res.json({
      success: true,
      message: "Deleted successfully",
    });
  } catch (err) {
    console.error("DELETE POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
exports.getNearbyPosts = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    const posts = await collectionPostModel.getNearbyPosts(latitude, longitude);

    res.json({
      success: true,
      data: posts,
    });
  } catch (err) {
    console.error("GET NEARBY POSTS ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};
exports.getAllPostsForAdmin = async (req, res) => {
  try {
    const posts = await collectionPostModel.getAllPostsForAdmin();

    res.json({
      success: true,
      data: posts,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
