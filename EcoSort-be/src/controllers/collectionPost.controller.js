const collectionPostModel = require("../models/collectionPost.model");
const notificationModel = require("../models/notification.model");
const userModel = require("../models/user.model");
const pool = require("../config/db");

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
    if (startDate && endDate && String(startDate) > String(endDate)) {
      return res.status(400).json({
        message:
          "Khoảng ngày không hợp lệ: từ ngày phải nhỏ hơn hoặc bằng đến ngày",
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

const APPROVED_COLLECTOR = "approved";

async function getCurrentUser(userId) {
  const user = await userModel.findUserById(userId);
  if (!user) {
    throw new Error("Không tìm thấy người dùng");
  }
  return user;
}

exports.createOffer = async (req, res) => {
  const collectorId = req.user.id;
  const postId = req.params.id;
  const message = req.body?.message || "";
  let collector;
  try {
    collector = await getCurrentUser(collectorId);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
  if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
    return res.status(403).json({
      message: "Chỉ tài khoản thu gom đã được duyệt mới được nhận đơn",
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const postResult = await client.query(
      `SELECT * FROM collection_posts WHERE id = $1::uuid FOR UPDATE`,
      [postId],
    );
    const post = postResult.rows[0];
    if (!post) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy bài đăng" });
    }
    if (post.user_id === collectorId) {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Không thể nhận bài của chính bạn" });
    }
    if (post.status !== "OPEN") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng không còn ở trạng thái OPEN" });
    }

    const offer = await collectionPostModel.createOffer(client, {
      postId,
      collectorId,
      message,
    });

    await collectionPostModel.updatePostStatus(client, {
      postId,
      status: "PENDING_USER_CONFIRM",
    });

    await client.query("COMMIT");

    await notificationModel.createNotification({
      user_id: post.user_id,
      type: "collector_offer_received",
      title: "Có người thu gom muốn nhận đơn của bạn",
      body: "Nhấn Xem để kiểm tra thông tin người thu gom.",
      metadata: { action: "view_offer", offerId: offer.id, postId },
    });

    return res.status(201).json({ success: true, data: offer });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "22P02") {
      return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
    }
    if (err.code === "23505") {
      return res
        .status(400)
        .json({ message: "Đơn này đã có yêu cầu nhận đang chờ xác nhận" });
    }
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.getOffersForMyPost = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const postId = req.params.id;
    const offers = await collectionPostModel.listOffersForPostOwner(
      postId,
      ownerId,
    );
    return res.json({ success: true, data: offers });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getOfferDetailForOwner = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const offerId = req.params.offerId;
    const row = await collectionPostModel.getOfferById(offerId);
    if (!row)
      return res
        .status(404)
        .json({ message: "Không tìm thấy yêu cầu nhận đơn" });
    if (row.post_owner_id !== ownerId) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền truy cập yêu cầu này" });
    }
    return res.json({
      success: true,
      data: {
        offer: {
          id: row.id,
          postId: row.post_id,
          collectorId: row.collector_id,
          status: row.status,
          message: row.message,
          createdAt: row.created_at,
        },
        collector: {
          id: row.collector_id,
          fullName: row.collector_full_name,
          avatarUrl: row.collector_avatar_url,
          phone: row.collector_phone,
          ratingCount: 0,
        },
        post: {
          id: row.post_id,
          title: row.post_title,
          status: row.post_status,
          wasteType: row.waste_type,
          quantityValue: row.quantity_value,
          quantityUnit: row.quantity_unit,
          address: row.address,
          contactPhone: row.contact_phone,
          paymentMethod: row.payment_method || "cash",
          imageUrl: row.image_url,
          images: row.images,
          caption: row.caption,
          description: row.description,
          latitude: row.latitude,
          longitude: row.longitude,
          createdAt: row.post_created_at,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.acceptOffer = async (req, res) => {
  const ownerId = req.user.id;
  const offerId = req.params.offerId;
  const contactPhone = req.body?.contactPhone;
  const paymentMethod = req.body?.paymentMethod || "cash";
  const allowedPaymentMethods = new Set(["cash"]);
  if (!allowedPaymentMethods.has(String(paymentMethod).toLowerCase())) {
    return res
      .status(400)
      .json({ message: "Phương thức thanh toán chưa được hỗ trợ" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const rowResult = await client.query(
      `
        SELECT o.*, cp.user_id AS post_owner_id, cp.status AS post_status
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        WHERE o.id = $1::uuid
        FOR UPDATE
      `,
      [offerId],
    );
    const row = rowResult.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return res
        .status(404)
        .json({ message: "Không tìm thấy yêu cầu nhận đơn" });
    }
    if (row.post_owner_id !== ownerId) {
      await client.query("ROLLBACK");
      return res
        .status(403)
        .json({ message: "Bạn không có quyền thực hiện thao tác này" });
    }
    if (row.status !== "pending") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Yêu cầu này không còn ở trạng thái chờ" });
    }
    if (
      row.post_status !== "PENDING_USER_CONFIRM" &&
      row.post_status !== "OPEN"
    ) {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng không còn khả dụng để chấp nhận" });
    }

    await collectionPostModel.updateOfferStatus(client, offerId, "accepted");
    await collectionPostModel.rejectOtherOffersForPost(client, {
      postId: row.post_id,
      acceptedOfferId: offerId,
    });

    const postUpdated = await client.query(
      `
        UPDATE collection_posts
        SET status = 'ASSIGNED',
            collector_id = $2::uuid,
            contact_phone = COALESCE($3::text, contact_phone),
            payment_method = COALESCE($4::varchar, payment_method),
            updated_at = NOW()
        WHERE id = $1::uuid
        RETURNING *
      `,
      [
        row.post_id,
        row.collector_id,
        contactPhone || null,
        paymentMethod || "cash",
      ],
    );

    await client.query("COMMIT");

    await notificationModel.createNotification({
      user_id: row.collector_id,
      type: "collector_offer_accepted",
      title: "Đơn thu gom đã được chấp nhận",
      body: "Người dân đã chấp nhận yêu cầu nhận đơn của bạn. Nhấn Xem đơn để tiếp tục.",
      metadata: { action: "view_assigned_post", postId: row.post_id, offerId },
    });

    return res.json({ success: true, data: postUpdated.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "22P02") {
      return res.status(400).json({ message: "ID yêu cầu nhận không hợp lệ" });
    }
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.cancelMyPost = async (req, res) => {
  const ownerId = req.user.id;
  const postId = req.params.id;
  const cancelReason = req.body?.reason || null;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const postResult = await client.query(
      `SELECT * FROM collection_posts WHERE id = $1::uuid FOR UPDATE`,
      [postId],
    );
    const post = postResult.rows[0];
    if (!post) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy bài đăng" });
    }
    if (post.user_id !== ownerId) {
      await client.query("ROLLBACK");
      return res
        .status(403)
        .json({ message: "Bạn không có quyền hủy bài này" });
    }
    if (post.status === "COMPLETED" || post.status === "CANCELLED") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng đã kết thúc, không thể hủy" });
    }

    const pendingCollectorsResult = await client.query(
      `
        SELECT DISTINCT collector_id
        FROM collection_post_offers
        WHERE post_id = $1::uuid AND status = 'pending'
      `,
      [postId],
    );
    const pendingCollectorIds = pendingCollectorsResult.rows
      .map((row) => row.collector_id)
      .filter(Boolean);

    const updated = await collectionPostModel.updatePostStatus(client, {
      postId,
      status: "CANCELLED",
      cancelReason,
    });
    await collectionPostModel.cancelPendingOffersForPost(client, postId);

    await client.query("COMMIT");

    if (post.collector_id) {
      await notificationModel.createNotification({
        user_id: post.collector_id,
        type: "collector_post_cancelled",
        title: "Đơn thu gom đã bị hủy",
        body: "Người dân đã hủy đơn thu gom này.",
        metadata: { postId, action: "view_assigned_post" },
      });
    }
    for (const collectorId of pendingCollectorIds) {
      await notificationModel.createNotification({
        user_id: collectorId,
        type: "collector_post_cancelled",
        title: "Đơn thu gom đã bị hủy",
        body: "Người dân đã hủy đơn trong lúc chờ xác nhận.",
        metadata: { postId },
      });
    }

    return res.json({ success: true, data: updated });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "22P02") {
      return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
    }
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.getCollectorAssignedPosts = async (req, res) => {
  try {
    const collectorId = req.user.id;
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res
        .status(403)
        .json({ message: "Tài khoản chưa được duyệt thu gom" });
    }
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const posts = await collectionPostModel.listAssignedForCollector(
      collectorId,
      {
        limit,
        offset,
      },
    );
    return res.json({ success: true, data: posts, limit, offset });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.collectorCompletePost = async (req, res) => {
  const collectorId = req.user.id;
  const postId = req.params.id;
  try {
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res
        .status(403)
        .json({ message: "Tài khoản chưa được duyệt thu gom" });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const updated = await collectionPostModel.markCollectorCompleted(client, {
        postId,
        collectorId,
      });
      if (!updated) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message:
            "Không thể cập nhật. Đơn phải ở trạng thái ASSIGNED và chưa đánh dấu hoàn tất",
        });
      }
      await client.query("COMMIT");

      await notificationModel.createNotification({
        user_id: updated.user_id,
        type: "collector_marked_completed",
        title: "Người thu gom đã báo hoàn tất",
        body: "Hãy vào mục đơn thu gom của bạn để xác nhận hoàn tất giao dịch.",
        metadata: { action: "view_owner_transactions", postId: updated.id },
      });

      return res.json({ success: true, data: updated });
    } catch (err) {
      await client.query("ROLLBACK");
      if (err.code === "22P02") {
        return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
      }
      if (err.code === "42703") {
        return res.status(500).json({
          message:
            "Thiếu cột phase 2 trong database (collector_completed_at/resident_confirmed_at). Vui lòng chạy migration: Database/migrate_collection_phase2_completion.sql",
        });
      }
      return res.status(500).json({ message: err.message });
    } finally {
      client.release();
    }
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.ownerConfirmCompleted = async (req, res) => {
  const ownerId = req.user.id;
  const postId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updated = await collectionPostModel.confirmCompletedByOwner(client, {
      postId,
      ownerId,
    });
    if (!updated) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message:
          "Không thể xác nhận. Đơn cần ở trạng thái ASSIGNED và đã được người thu gom báo hoàn tất",
      });
    }
    await client.query("COMMIT");

    if (updated.collector_id) {
      await notificationModel.createNotification({
        user_id: updated.collector_id,
        type: "resident_confirmed_completed",
        title: "Người dân đã xác nhận hoàn tất",
        body: "Giao dịch thu gom đã hoàn tất thành công.",
        metadata: { action: "view_assigned_post", postId: updated.id },
      });
    }

    return res.json({ success: true, data: updated });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "22P02") {
      return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
    }
    if (err.code === "42703") {
      return res.status(500).json({
        message:
          "Thiếu cột phase 2 trong database (collector_completed_at/resident_confirmed_at). Vui lòng chạy migration: Database/migrate_collection_phase2_completion.sql",
      });
    }
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.getOwnerTransactions = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const rows = await collectionPostModel.listOwnerTransactions(ownerId, {
      limit,
      offset,
    });
    return res.json({ success: true, data: rows, limit, offset });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getCollectorHistory = async (req, res) => {
  try {
    const collectorId = req.user.id;
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res
        .status(403)
        .json({ message: "Tài khoản chưa được duyệt thu gom" });
    }
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const status = req.query.status
      ? String(req.query.status).toUpperCase()
      : "";
    const rows = await collectionPostModel.listCollectorHistory(collectorId, {
      status,
      limit,
      offset,
    });
    return res.json({ success: true, data: rows, limit, offset });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getCollectorSummary = async (req, res) => {
  try {
    const collectorId = req.user.id;
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res
        .status(403)
        .json({ message: "Tài khoản chưa được duyệt thu gom" });
    }
    const data = await collectionPostModel.getCollectorSummary(collectorId);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
