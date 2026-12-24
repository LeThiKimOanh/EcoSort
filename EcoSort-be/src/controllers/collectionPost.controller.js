const collectionPostModel = require("../models/collectionPost.model");
const transactionModel = require("../models/collection_transaction.model");
const ratingModel = require("../models/collection_rating.model");
const notificationModel = require("../models/notification.model");
const userModel = require("../models/user.model");
const chatModel = require("../models/chat.model");
const {
  emitConversationCreated,
  emitConversationsClosed,
} = require("../socket/chat.socket");
const pool = require("../config/db");

const normalizeImages = (images, imageUrl) => {
  let parsed = [];

  if (Array.isArray(images)) {
    parsed = images;
  } else if (typeof images === "string") {
    try {
      parsed = JSON.parse(images);
    } catch {
      parsed = images.replace(/[{}]/g, "").split(",");
    }
  }

  parsed = parsed.filter(
    (img) =>
      typeof img === "string" &&
      img.trim() !== "" &&
      img !== "null" &&
      img.startsWith("http"),
  );

  if (parsed.length === 0 && imageUrl) {
    parsed = [imageUrl];
  }

  return parsed;
};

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
    const posts = await collectionPostModel.getAllPosts(req.user?.id);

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
    const post = await collectionPostModel.getPostById(
      req.params.id,
      req.user?.id,
    );

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const viewerId = req.user?.id ? String(req.user.id) : "";
    const isOwner = viewerId && String(post.user_id) === viewerId;
    const approval = String(post.approval_status || "").toUpperCase();
    if (
      !isOwner &&
      (post.deleted_at || (approval && approval !== "APPROVED"))
    ) {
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

    const post = await getPostBrief(id);
    if (post?.user_id && String(post.user_id) !== String(userId)) {
      const actor = await userModel.findUserById(userId);
      const actorName = String(actor?.full_name || "").trim() || "Ai đó";
      const preview = String(content).trim().slice(0, 80);
      await notifyPostOwner(post, {
        type: "post_commented",
        title: "Có bình luận mới trên bài đăng của bạn",
        body: `${actorName} đã bình luận: ${preview}${
          String(content).trim().length > 80 ? "…" : ""
        }`,
        metadata: {
          action: "view_collection_post",
          postId: post.id,
          commentId: comment?.id,
          actorId: userId,
        },
      });
    }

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

exports.deleteComment = async (req, res) => {
  try {
    const removed = await collectionPostModel.deleteComment(
      req.params.id,
      req.params.commentId,
      req.user.id,
    );
    if (!removed) {
      return res.status(404).json({ message: "Không thể xóa bình luận này" });
    }
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE COMMENT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.updateMyPost = async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || "").trim();
    if (!title) {
      return res.status(400).json({ message: "Hãy nhập tiêu đề bài đăng" });
    }
    const result = await collectionPostModel.updateMyPost(req.params.id, req.user.id, {
      title,
      caption: body.caption ?? null,
      description: body.description ?? null,
      wasteType: body.wasteType,
      quantityValue: body.quantityValue,
      quantityUnit: body.quantityUnit || "kg",
      images: body.images,
      address: body.address,
      latitude: body.latitude,
      longitude: body.longitude,
      startDate: body.startDate || null,
      endDate: body.endDate || null,
      contactPhone: body.contactPhone,
    });
    if (!result.ok && result.reason === "locked") {
      return res.status(400).json({
        message: "Không sửa được bài đang thu gom, đã hoàn tất hoặc đã hủy",
      });
    }
    if (!result.ok) {
      return res.status(404).json({ message: "Không tìm thấy bài đăng của bạn" });
    }
    res.json({ success: true, message: "Đã lưu bài đăng" });
  } catch (err) {
    console.error("UPDATE MY POST ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.purgeFromPostHistory = async (req, res) => {
  try {
    const result = await collectionPostModel.purgeFromPostHistory(
      req.params.id,
      req.user.id,
    );
    if (!result.ok && result.reason === "locked") {
      return res.status(400).json({
        message:
          "Bài đang có người gửi yêu cầu hoặc đang thu gom, nên không xóa được.",
      });
    }
    if (!result.ok && result.reason === "not-finished") {
      return res.status(400).json({
        message: "Chỉ xóa được bài đã hủy hoặc đã hoàn tất thu gom.",
      });
    }
    if (!result.ok) {
      return res.status(404).json({ message: "Không tìm thấy bài đăng của bạn" });
    }
    return res.json({
      success: true,
      message: "Đã xóa bài khỏi lịch sử và bảng tin.",
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.softDeleteMyPost = async (req, res) => {
  try {
    const result = await collectionPostModel.softDeleteMyPost(
      req.params.id,
      req.user.id,
    );
    if (!result.ok && result.reason === "locked") {
      return res.status(400).json({
        message:
          "Bài này đã có người xin nhận hoặc đang được thu gom, nên chưa xóa được.",
      });
    }
    if (!result.ok) {
      return res.status(404).json({ message: "Không tìm thấy bài đăng của bạn" });
    }
    res.json({
      success: true,
      message: "Đã xóa khỏi bảng tin. Bài được lưu trong lịch sử.",
    });
  } catch (err) {
    console.error("SOFT DELETE POST ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.restoreMyPost = async (req, res) => {
  try {
    const restored = await collectionPostModel.restoreMyPost(
      req.params.id,
      req.user.id,
    );
    if (!restored) {
      return res.status(404).json({ message: "Không thể đăng lại bài này" });
    }
    res.json({ success: true, message: "Đã đăng lại bài" });
  } catch (err) {
    console.error("RESTORE POST ERROR:", err);
    res.status(500).json({ message: err.message });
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

    if (result.liked) {
      const post = await getPostBrief(id);
      if (post?.user_id && String(post.user_id) !== String(userId)) {
        const actor = await userModel.findUserById(userId);
        const actorName = String(actor?.full_name || "").trim() || "Ai đó";
        await notifyPostOwner(post, {
          type: "post_liked",
          title: "Bài đăng của bạn vừa được thích",
          body: `${actorName} đã thích bài đăng ${postLabel(post)}.`,
          metadata: {
            action: "view_collection_post",
            postId: post.id,
            actorId: userId,
          },
        });
      }
    }

    res.json({
      success: true,
      liked: Boolean(result.liked),
    });
  } catch (err) {
    console.error("LIKE POST ERROR:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

/** Lấy thông tin tối thiểu của bài (chủ bài, tiêu đề, trạng thái duyệt) để gửi thông báo. */
async function getPostBrief(postId) {
  try {
    try {
      const r = await pool.query(
        `SELECT id, user_id, title, approval_status
         FROM collection_posts WHERE id = $1::uuid`,
        [postId],
      );
      return r.rows[0] ?? null;
    } catch (err) {
      if (err?.code !== "42703") throw err;
      // DB cũ chưa có cột approval_status
      const r = await pool.query(
        `SELECT id, user_id, title FROM collection_posts WHERE id = $1::uuid`,
        [postId],
      );
      return r.rows[0] ?? null;
    }
  } catch {
    return null;
  }
}

/** Gửi thông báo tới chủ bài; lỗi thông báo không được làm hỏng thao tác của admin. */
async function notifyPostOwner(post, { type, title, body, metadata }) {
  if (!post?.user_id) return;
  try {
    await notificationModel.createNotification({
      user_id: post.user_id,
      type,
      title,
      body,
      metadata,
    });
  } catch (err) {
    console.error("NOTIFY POST OWNER ERROR:", err.message);
  }
}

const postLabel = (post) =>
  post?.title ? `"${String(post.title).trim()}"` : "của bạn";

const orderCode = (postId) =>
  String(postId || "")
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase();

const orderNote = (postId) => {
  const code = orderCode(postId);
  return code ? `Mã đơn ${code}.` : "";
};

async function userBrief(userId) {
  if (!userId) return { full_name: "", phone: "" };
  try {
    const result = await pool.query(
      `SELECT full_name, phone FROM users WHERE id = $1::uuid`,
      [userId],
    );
    return result.rows[0] || { full_name: "", phone: "" };
  } catch {
    return { full_name: "", phone: "" };
  }
}

const personLine = (person, fallback) => {
  const name = String(person?.full_name || fallback).trim();
  const phone = String(person?.phone || "").trim();
  return phone ? `${name} · ${phone}` : name;
};

exports.approvePost = async (req, res) => {
  try {
    const before = await getPostBrief(req.params.id);
    const post = await collectionPostModel.approvePost(req.params.id);

    if (post && String(before?.approval_status).toUpperCase() !== "APPROVED") {
      await notifyPostOwner(before ?? post, {
        type: "post_approved",
        title: "Bài đăng đã được duyệt",
        body: `Bài đăng ${postLabel(before ?? post)} đã được admin duyệt và hiển thị cho người thu gom. ${orderNote(post.id)}`,
        metadata: {
          action: "view_collection_post",
          postId: post.id,
          status: "APPROVED",
        },
      });
    }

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
    const reason = String(req.body?.reason ?? "").trim();
    const before = await getPostBrief(req.params.id);
    const post = await collectionPostModel.rejectPost(req.params.id);

    if (post && String(before?.approval_status).toUpperCase() !== "REJECTED") {
      const label = postLabel(before ?? post);
      await notifyPostOwner(before ?? post, {
        type: "post_rejected",
        title: "Bài đăng bị từ chối",
        body: reason
          ? `Bài đăng ${label} đã bị từ chối. Lý do: ${reason}. ${orderNote(post.id)}`
          : `Bài đăng ${label} đã bị admin từ chối. ${orderNote(post.id)}`,
        metadata: {
          postId: post.id,
          status: "REJECTED",
          ...(reason ? { reason } : {}),
        },
      });
    }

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
    const before = await getPostBrief(req.params.id);
    const deleted = await collectionPostModel.deletePost(req.params.id);

    if (deleted) {
      await notifyPostOwner(before ?? deleted, {
        type: "post_deleted",
        title: "Bài đăng đã bị xóa",
        body: `Bài đăng ${postLabel(before ?? deleted)} đã bị admin xóa khỏi hệ thống.`,
        metadata: { postId: deleted.id, status: "DELETED" },
      });
    }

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
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({
        message: "Thiếu hoặc sai tọa độ latitude/longitude",
      });
    }

    const maxRadiusKm = Number(req.query.radiusKm) || 30;

    const posts = await collectionPostModel.getNearbyPosts(
      latitude,
      longitude,
      {
        excludeUserId: req.user.id,
        maxRadiusKm,
      },
    );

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

/** Canonical lifecycle: WAITING_COLLECTOR | COLLECTING | COMPLETED | CANCELLED (legacy aliases still accepted). */
const normalizeCollectionStatus = (rawStatus) => {
  const s = String(rawStatus || "").toUpperCase();
  if (s === "WAITING_COLLECTOR" || s === "OPEN" || s === "PENDING_USER_CONFIRM")
    return "WAITING_COLLECTOR";
  if (s === "COLLECTING" || s === "ASSIGNED" || s === "COLLECTED")
    return "COLLECTING";
  if (s === "COMPLETED") return "COMPLETED";
  if (s === "CANCELLED" || s === "REJECTED") return "CANCELLED";
  return "";
};

async function getCurrentUser(userId) {
  const user = await userModel.findUserById(userId);
  if (!user) {
    throw new Error("Không tìm thấy người dùng");
  }
  return user;
}

/**
 * Dữ liệu cho bản đồ "Khám phá" của người thu gom.
 * - Chỉ collector đã được duyệt mới gọi được.
 * - Chỉ trả các trường cần hiển thị (không có số điện thoại / email người đăng).
 */
exports.getMapPosts = async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({
        message: "Thiếu hoặc sai tọa độ latitude/longitude",
      });
    }

    let collector;
    try {
      collector = await getCurrentUser(req.user.id);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res.status(403).json({
        message: "Chỉ người thu gom đã được duyệt mới xem được bản đồ yêu cầu",
      });
    }

    const maxRadiusKm = Number(req.query.radiusKm) || 10;

    const posts = await collectionPostModel.getNearbyPosts(
      latitude,
      longitude,
      { excludeUserId: req.user.id, maxRadiusKm, limit: 50 },
    );

    const data = posts.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      waste_type: p.waste_type,
      quantity_value: p.quantity_value,
      quantity_unit: p.quantity_unit,
      image_url: p.image_url,
      images: p.images,
      address: p.address,
      latitude: p.latitude,
      longitude: p.longitude,
      pickup_date: p.pickup_date,
      pickup_time_from: p.pickup_time_from,
      pickup_time_to: p.pickup_time_to,
      created_at: p.created_at,
      full_name: p.full_name,
      distance: p.distance,
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error("GET MAP POSTS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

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
    const postStatus = normalizeCollectionStatus(
      post.collection_status || post.status,
    );
    if (postStatus !== "WAITING_COLLECTOR") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng không còn ở trạng thái chờ người nhận" });
    }
    if (String(post.approval_status || "").toUpperCase() !== "APPROVED") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng chưa được duyệt" });
    }
    if (post.deleted_at) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Bài đăng đã bị xóa" });
    }

    const offer = await collectionPostModel.createOffer(client, {
      postId,
      collectorId,
      message,
    });

    await client.query("COMMIT");

    const collector = await userBrief(collectorId);
    await notificationModel.createNotification({
      user_id: post.user_id,
      type: "collector_offer_received",
      title: "Có yêu cầu thu gom mới",
      body: `${personLine(collector, "Người thu gom")} muốn nhận đơn của bạn. ${orderNote(postId)}`,
      metadata: {
        action: "view_offer",
        offerId: offer.id,
        postId,
        collectorName: collector.full_name || "",
        collectorPhone: collector.phone || "",
      },
    });

    return res.status(201).json({ success: true, data: offer });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "22P02") {
      return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
    }
    if (err.code === "OFFER_ALREADY_PENDING" || err.code === "OFFER_ALREADY_ACCEPTED") {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === "23505") {
      const alreadyMine = err.constraint === "uq_collection_post_offer_post_collector";
      return res.status(400).json({
        message: alreadyMine
          ? "Bạn đã từng gửi yêu cầu cho đơn này."
          : "Đơn này đã có yêu cầu nhận đang chờ xác nhận",
      });
    }
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.listMyOffers = async (req, res) => {
  try {
    const rows = await collectionPostModel.listOffersForCollector(req.user.id);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.deleteMyOffer = async (req, res) => {
  try {
    const deleted = await collectionPostModel.deleteCollectorOffer(
      req.params.offerId,
      req.user.id,
    );
    if (!deleted) {
      return res.status(404).json({
        message:
          "Không thể xóa đơn này. Chỉ xóa được đơn người dân đã từ chối hoặc đã hủy.",
      });
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.cancelMyPendingOffer = async (req, res) => {
  const collectorId = req.user.id;
  const offerId = req.params.offerId;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `
        SELECT o.*, cp.user_id AS post_owner_id
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        WHERE o.id = $1::uuid
        FOR UPDATE OF o
      `,
      [offerId],
    );
    const offer = result.rows[0];
    if (!offer) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy yêu cầu thu gom" });
    }
    if (offer.collector_id !== collectorId) {
      await client.query("ROLLBACK");
      return res.status(403).json({ message: "Bạn không có quyền hủy yêu cầu này" });
    }
    if (offer.status !== "pending") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Yêu cầu này không còn ở trạng thái chờ xác nhận" });
    }
    await collectionPostModel.updateOfferStatus(client, offerId, "cancelled");
    await client.query("COMMIT");

    const collector = await userBrief(collectorId);
    await notificationModel.createNotification({
      user_id: offer.post_owner_id,
      type: "collector_offer_cancelled",
      title: "Người thu gom đã hủy yêu cầu",
      body: `${personLine(collector, "Người thu gom")} đã hủy yêu cầu nhận đơn. Bài đăng mở lại cho người khác. ${orderNote(offer.post_id)}`,
      metadata: {
        action: "view_collection_post",
        postId: offer.post_id,
        offerId,
        collectorName: collector.full_name || "",
        collectorPhone: collector.phone || "",
      },
    });

    return res.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

exports.rejectOffer = async (req, res) => {
  const ownerId = req.user.id;
  const offerId = req.params.offerId;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `
        SELECT o.*, cp.user_id AS post_owner_id
        FROM collection_post_offers o
        JOIN collection_posts cp ON cp.id = o.post_id
        WHERE o.id = $1::uuid
        FOR UPDATE OF o
      `,
      [offerId],
    );
    const offer = result.rows[0];
    if (!offer) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy yêu cầu nhận đơn" });
    }
    if (offer.post_owner_id !== ownerId) {
      await client.query("ROLLBACK");
      return res
        .status(403)
        .json({ message: "Bạn không có quyền từ chối yêu cầu này" });
    }
    if (offer.status !== "pending") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Yêu cầu này không còn ở trạng thái chờ xác nhận" });
    }
    await collectionPostModel.updateOfferStatus(client, offerId, "rejected");
    await client.query("COMMIT");

    await notificationModel.createNotification({
      user_id: offer.collector_id,
      type: "collector_offer_rejected",
      title: "Yêu cầu thu gom bị từ chối",
      body: `Người dân đã từ chối yêu cầu nhận đơn của bạn. ${orderNote(offer.post_id)}`,
      metadata: {
        action: "view_collection_post",
        postId: offer.post_id,
        offerId,
      },
    });

    return res.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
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
        collector: await (async () => {
          const summary = await ratingModel.summaryForCollector(row.collector_id);
          return {
            id: row.collector_id,
            fullName: row.collector_full_name,
            full_name: row.collector_full_name,
            avatarUrl: row.collector_avatar_url,
            avatar_url: row.collector_avatar_url,
            phone: row.collector_phone,
            vehicleType: row.collector_vehicle_type || "",
            vehicle_type: row.collector_vehicle_type || "",
            serviceArea: row.collector_service_area || "",
            service_area: row.collector_service_area || "",
            ratingCount: summary.count,
            rating_count: summary.count,
            ratingAverage: summary.average,
            rating_average: summary.average,
          };
        })(),
        post: {
          id: row.post_id,
          title: row.post_title,
          collectionStatus: row.post_status,
          wasteType: row.waste_type,
          quantityValue: row.quantity_value,
          quantityUnit: row.quantity_unit,
          address: row.address,
          contactPhone: row.contact_phone,
          paymentMethod: row.payment_method || "cash",
          images: normalizeImages(row.images, row.image_url),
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

function validateContactPhone(value) {
  const raw = String(value || "").trim();
  if (!raw) {
    return { error: "Hãy nhập số điện thoại để người thu gom liên lạc." };
  }
  const compact = raw.replace(/[\s.-]/g, "");
  let digits = compact;
  if (digits.startsWith("+84")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("84")) digits = `0${digits.slice(2)}`;
  if (!/^\d+$/.test(digits)) {
    return { error: "Số điện thoại không đúng. Chỉ nhập chữ số, bắt đầu bằng 0." };
  }
  if (digits.length < 10) {
    return { error: "Số điện thoại chưa đủ. Hãy nhập đủ 10 số." };
  }
  if (!/^0(3|5|7|8|9)\d{8}$/.test(digits)) {
    return {
      error:
        "Số điện thoại không đúng. Hãy nhập số di động 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.",
    };
  }
  return { phone: digits };
}

exports.acceptOffer = async (req, res) => {
  const ownerId = req.user.id;
  const offerId = req.params.offerId;
  const phoneCheck = validateContactPhone(req.body?.contactPhone);
  if (phoneCheck.error) {
    return res.status(400).json({ message: phoneCheck.error });
  }
  const contactPhone = phoneCheck.phone;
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
    /* SAVEPOINT: nếu SELECT thử cột collection_status lỗi (42703), TX không bị abort vĩnh viễn */
    await client.query("SAVEPOINT accept_offer_row");

    let rowResult;
    try {
      rowResult = await client.query(
        `
          SELECT o.*, cp.user_id AS post_owner_id, COALESCE(cp.collection_status, cp.status) AS post_status
          FROM collection_post_offers o
          JOIN collection_posts cp ON cp.id = o.post_id
          WHERE o.id = $1::uuid
          FOR UPDATE
        `,
        [offerId],
      );
    } catch (err) {
      if (err?.code !== "42703") throw err;
      await client.query("ROLLBACK TO SAVEPOINT accept_offer_row");
      rowResult = await client.query(
        `
          SELECT o.*, cp.user_id AS post_owner_id, cp.status AS post_status
          FROM collection_post_offers o
          JOIN collection_posts cp ON cp.id = o.post_id
          WHERE o.id = $1::uuid
          FOR UPDATE
        `,
        [offerId],
      );
    }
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
    const postStatus = normalizeCollectionStatus(row.post_status);
    if (postStatus !== "WAITING_COLLECTOR") {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ message: "Bài đăng không còn khả dụng để chấp nhận" });
    }

    const previousConversationResult = await client.query(
      `
        SELECT id, status
        FROM chat_conversations
        WHERE offer_id = $1::uuid
        FOR UPDATE
      `,
      [offerId],
    );
    if (previousConversationResult.rows[0]?.status === "closed") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message:
          "Yêu cầu này đã có phòng chat kết thúc và không thể mở lại giao dịch",
      });
    }

    await collectionPostModel.updateOfferStatus(client, offerId, "accepted");
    await collectionPostModel.rejectOtherOffersForPost(client, {
      postId: row.post_id,
      acceptedOfferId: offerId,
    });

    await client.query("SAVEPOINT accept_offer_post_update");
    let postUpdated;
    try {
      postUpdated = await client.query(
        `
    UPDATE collection_posts

    SET
      collection_status = 'COLLECTING',
      status = 'COLLECTING',
      collector_id = $2::uuid,

      contact_phone = COALESCE(
        $3::text,
        contact_phone
      ),

      payment_method = COALESCE(
        $4::varchar,
        payment_method
      ),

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
    } catch (err) {
      if (err?.code === "23514") {
        /* DB cũ: check status không có COLLECTING — dùng ASSIGNED; đọc lại vẫn coi là đang thu gom */
        await client.query("ROLLBACK TO SAVEPOINT accept_offer_post_update");
        try {
          postUpdated = await client.query(
            `
    UPDATE collection_posts
    SET
      collection_status = 'COLLECTING',
      status = 'ASSIGNED',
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
        } catch (e1) {
          if (e1?.code !== "42703") throw e1;
          await client.query("ROLLBACK TO SAVEPOINT accept_offer_post_update");
          try {
            postUpdated = await client.query(
              `
    UPDATE collection_posts
    SET
      collection_status = 'COLLECTING',
      status = 'ASSIGNED',
      collector_id = $2::uuid,
      contact_phone = COALESCE($3::text, contact_phone),
      updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING *
    `,
              [row.post_id, row.collector_id, contactPhone || null],
            );
          } catch (e2) {
            if (e2?.code !== "42703") throw e2;
            await client.query("ROLLBACK TO SAVEPOINT accept_offer_post_update");
            postUpdated = await client.query(
              `
    UPDATE collection_posts
    SET
      status = 'ASSIGNED',
      collector_id = $2::uuid,
      contact_phone = COALESCE($3::text, contact_phone),
      updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING *
    `,
              [row.post_id, row.collector_id, contactPhone || null],
            );
          }
        }
      } else if (err?.code !== "42703") throw err;
      else {
      await client.query("ROLLBACK TO SAVEPOINT accept_offer_post_update");
      try {
        postUpdated = await client.query(
          `
    UPDATE collection_posts
    SET
      collection_status = 'COLLECTING',
      status = 'COLLECTING',
      collector_id = $2::uuid,
      contact_phone = COALESCE($3::text, contact_phone),
      updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING *
    `,
          [row.post_id, row.collector_id, contactPhone || null],
        );
      } catch (err2) {
        if (err2?.code !== "42703") throw err2;
        await client.query("ROLLBACK TO SAVEPOINT accept_offer_post_update");
        postUpdated = await client.query(
          `
    UPDATE collection_posts
    SET
      status = 'COLLECTING',
      collector_id = $2::uuid,
      contact_phone = COALESCE($3::text, contact_phone),
      updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING *
    `,
          [row.post_id, row.collector_id, contactPhone || null],
        );
      }
      }
    }

    if (!postUpdated?.rows?.[0]) {
      await client.query("ROLLBACK");
      return res.status(500).json({
        message:
          "Không cập nhật được bài đăng sau khi chấp nhận. Kiểm tra constraint status và migration database.",
      });
    }

    await client.query(
      `
        INSERT INTO chat_conversations (offer_id)
        VALUES ($1::uuid)
        ON CONFLICT (offer_id) DO NOTHING
      `,
      [offerId],
    );
    const conversationResult = await client.query(
      `
        SELECT id, offer_id, status, created_at
        FROM chat_conversations
        WHERE offer_id = $1::uuid
      `,
      [offerId],
    );
    const conversation = conversationResult.rows[0];
    if (!conversation || conversation.status !== "active") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Không thể tạo phòng chat cho yêu cầu này",
      });
    }

    await client.query("COMMIT");
    emitConversationCreated(
      req.app.get("io"),
      conversation,
      ownerId,
      row.collector_id,
    );

    const owner = await userBrief(ownerId);
    await notificationModel.createNotification({
      user_id: row.collector_id,
      type: "collector_offer_accepted",
      title: "Người dân đã chấp nhận yêu cầu",
      body: `${personLine(owner, "Người dân")} đã chấp nhận yêu cầu thu gom của bạn. ${orderNote(row.post_id)}`,
      metadata: { action: "view_assigned_post", postId: row.post_id, offerId },
    });

    return res.json({
      success: true,
      data: postUpdated.rows[0],
      conversation,
    });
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
    const flowStatus = normalizeCollectionStatus(
      post.collection_status || post.status,
    );
    if (flowStatus === "COMPLETED" || flowStatus === "CANCELLED") {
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
    const closedConversationIds = await chatModel.closeConversationsForPost(
      client,
      postId,
    );

    await client.query("COMMIT");
    emitConversationsClosed(
      req.app.get("io"),
      closedConversationIds,
      "cancelled",
    );

    if (post.collector_id) {
      await notificationModel.createNotification({
        user_id: post.collector_id,
        type: "collector_post_cancelled",
        title: "Người dân đã hủy đơn thu gom",
        body: `Đơn đang thu gom đã bị người dân hủy. ${orderNote(postId)}`,
        metadata: { postId, action: "view_assigned_post" },
      });
    }
    for (const pendingCollectorId of pendingCollectorIds) {
      await notificationModel.createNotification({
        user_id: pendingCollectorId,
        type: "collector_post_cancelled",
        title: "Người dân đã hủy đơn thu gom",
        body: `Đơn bạn đang chờ xác nhận đã bị người dân hủy. ${orderNote(postId)}`,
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

const parseMoney = (value) => {
  const number = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(number) ? number : null;
};

const buildReceiptLines = async (client, rawLines) => {
  if (!Array.isArray(rawLines) || rawLines.length < 1) {
    const error = new Error("Hãy nhập ít nhất một dòng cân.");
    error.status = 400;
    throw error;
  }
  const lines = [];
  for (let index = 0; index < rawLines.length; index += 1) {
    const raw = rawLines[index] || {};
    const materialId = Number(raw.materialId);
    const unit = String(raw.unit || "");
    const weight = parseMoney(raw.weight);
    const price = parseMoney(raw.price);
    if (!Number.isInteger(materialId) || materialId <= 0) {
      const error = new Error("Mỗi dòng cần chọn loại phế liệu.");
      error.status = 400;
      throw error;
    }
    if (!transactionModel.KG_PER_UNIT[unit]) {
      const error = new Error("Đơn vị tính không hợp lệ.");
      error.status = 400;
      throw error;
    }
    if (weight == null || weight <= 0 || price == null || price <= 0) {
      const error = new Error("Mỗi dòng cần số cân và giá lớn hơn 0.");
      error.status = 400;
      throw error;
    }
    const material = await client.query(
      `
        SELECT id, name, min_price, max_price
        FROM scrap_materials
        WHERE id = $1 AND is_active = TRUE
      `,
      [materialId],
    );
    const row = material.rows[0];
    if (!row) {
      const error = new Error("Loại phế liệu không còn trong danh mục mua bán.");
      error.status = 400;
      throw error;
    }
    const min = row.min_price == null ? null : Number(row.min_price);
    const max = row.max_price == null ? null : Number(row.max_price);
    const hasMin = Number.isFinite(min) && min > 0;
    const hasMax = Number.isFinite(max) && max > 0;
    if (!hasMin && !hasMax) {
      const error = new Error(`Admin chưa quy định khoảng giá cho ${row.name}.`);
      error.status = 400;
      throw error;
    }
    if ((hasMin && price < min) || (hasMax && price > max)) {
      const error = new Error(`Giá ${row.name} nằm ngoài khoảng admin cho phép.`);
      error.status = 400;
      throw error;
    }
    const weightKg = weight * transactionModel.KG_PER_UNIT[unit];
    lines.push({
      scrapMaterialId: row.id,
      materialName: row.name,
      unit,
      weight,
      weightKg,
      unitPriceVnd: price,
      minPriceVnd: hasMin ? min : null,
      maxPriceVnd: hasMax ? max : null,
      lineAmount: Math.round(weightKg * price),
      sortOrder: index,
    });
  }
  return lines;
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
    const imageUrl = req.file?.path || req.file?.secure_url || "";
    if (!imageUrl) {
      return res.status(400).json({ message: "Hãy gửi ảnh minh chứng giao dịch." });
    }
    let rawLines = req.body?.lines;
    if (typeof rawLines === "string") {
      try {
        rawLines = JSON.parse(rawLines);
      } catch {
        return res.status(400).json({ message: "Danh sách cân không hợp lệ." });
      }
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const postResult = await client.query(
        `
          SELECT cp.*, owner.full_name AS owner_name, owner.phone AS owner_phone
          FROM collection_posts cp
          JOIN users owner ON owner.id = cp.user_id
          WHERE cp.id = $1::uuid
          FOR UPDATE
        `,
        [postId],
      );
      const post = postResult.rows[0];
      if (!post || post.collector_id !== collectorId) {
        await client.query("ROLLBACK");
        return res.status(403).json({ message: "Bạn không phải người đang thu đơn này." });
      }
      const lines = await buildReceiptLines(client, rawLines);
      const totalAmount = lines.reduce((sum, line) => sum + line.lineAmount, 0);
      await transactionModel.createCompleted(client, {
        postId,
        collectorId,
        residentId: post.user_id,
        collectorName: collector.full_name || "Người thu gom",
        collectorPhone: collector.phone || null,
        residentName: post.owner_name || "Người dân",
        residentPhone: post.owner_phone || post.contact_phone || null,
        address: post.address || null,
        totalAmount,
        imageUrl,
        lines,
      });
      const updated = await collectionPostModel.markCollectorCompleted(client, {
        postId,
        collectorId,
      });
      if (!updated) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Đơn phải đang thu gom thì mới hoàn tất được.",
        });
      }
      let closedConversationIds = [];
      await client.query("SAVEPOINT close_chat");
      try {
        closedConversationIds = await chatModel.closeConversationsForPost(
          client,
          postId,
        );
        await client.query("RELEASE SAVEPOINT close_chat");
      } catch (chatErr) {
        await client.query("ROLLBACK TO SAVEPOINT close_chat");
        if (chatErr?.code !== "42P01") throw chatErr;
      }
      await client.query("COMMIT");
      emitConversationsClosed(
        req.app.get("io"),
        closedConversationIds,
        "completed",
      );

      const collectorBrief = await userBrief(collectorId);
      await notificationModel.createNotification({
        user_id: updated.user_id,
        type: "collector_marked_completed",
        title: "Giao dịch thu gom đã hoàn tất",
        body: `${personLine(collectorBrief, "Người thu gom")} đã xác nhận giao tiền và hoàn tất đơn. ${orderNote(updated.id)}`,
        metadata: {
          action: "view_owner_transactions",
          postId: updated.id,
          collectorName: collectorBrief.full_name || "",
          collectorPhone: collectorBrief.phone || "",
        },
      });

      return res.json({ success: true, data: updated });
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("COMPLETE POST ERROR:", err?.code, err?.message || err);
      if (err.status) return res.status(err.status).json({ message: err.message });
      if (err.code === "23505") {
        return res.status(400).json({ message: "Đơn này đã có biên lai." });
      }
      if (err.code === "22P02") {
        return res.status(400).json({ message: "ID bài đăng không hợp lệ" });
      }
      if (err.code === "42P01") {
        return res.status(500).json({
          message: "Thiếu bảng biên lai trong database. Hãy chạy file SQL giao dịch rồi thử lại.",
        });
      }
      return res.status(500).json({
        message: err.message || "Không cập nhật được giao dịch.",
      });
    } finally {
      client.release();
    }
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getCollectionReceipt = async (req, res) => {
  try {
    const found = await transactionModel.findReceiptByPost(req.params.id, req.user.id);
    if (!found) {
      return res.status(404).json({ message: "Chưa có biên lai cho đơn này." });
    }
    const { transaction, lines, photos } = found;
    const [rating, collectorRating] = await Promise.all([
      ratingModel.findByPostId(transaction.post_id),
      ratingModel.summaryForCollector(transaction.collector_id),
    ]);
    return res.json({
      success: true,
      data: {
        id: transaction.id,
        postId: transaction.post_id,
        completedAt: transaction.completed_at,
        paymentMethod: transaction.payment_method,
        totalAmount: Number(transaction.total_amount),
        address: transaction.address,
        collectorName: transaction.collector_name,
        collectorPhone: transaction.collector_phone,
        residentName: transaction.resident_name,
        residentPhone: transaction.resident_phone,
        lines: lines.map((line) => ({
          id: line.id,
          materialName: line.material_name,
          unit: line.unit,
          weight: Number(line.weight),
          weightKg: Number(line.weight_kg),
          unitPriceVnd: Number(line.unit_price_vnd),
          lineAmount: Number(line.line_amount),
        })),
        photos: photos.map((photo) => ({
          id: photo.id,
          kind: photo.kind,
          imageUrl: photo.image_url,
        })),
        isResident: transaction.resident_id === req.user.id,
        viewerCanRate: transaction.resident_id === req.user.id && !rating,
        rating: rating
          ? {
              stars: Number(rating.stars),
              comment: rating.comment || "",
              createdAt: rating.created_at,
            }
          : null,
        collectorRating,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.createCollectionRating = async (req, res) => {
  const residentId = req.user.id;
  const postId = req.params.id;
  const stars = Number(req.body?.stars);
  const comment = String(req.body?.comment || "").trim();
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: "Hãy chọn từ 1 đến 5 sao." });
  }
  if (comment.length > 300) {
    return res.status(400).json({ message: "Nhận xét tối đa 300 ký tự." });
  }

  try {
    const found = await transactionModel.findReceiptByPost(postId, residentId);
    if (!found || found.transaction.resident_id !== residentId) {
      return res.status(403).json({
        message: "Chỉ người dân của đơn đã hoàn tất mới đánh giá được.",
      });
    }
    const row = await ratingModel.create({
      transactionId: found.transaction.id,
      postId,
      residentId,
      collectorId: found.transaction.collector_id,
      stars,
      comment,
    });
    const collectorRating = await ratingModel.summaryForCollector(
      found.transaction.collector_id,
    );
    try {
      const resident = await userBrief(residentId);
      const preview = comment.replace(/\s+/g, " ").trim();
      const shortPreview = preview.length > 80 ? `${preview.slice(0, 80)}…` : preview;
      await notificationModel.createNotification({
        user_id: found.transaction.collector_id,
        type: "collection_rated",
        title: "Bạn nhận được đánh giá mới",
        body: shortPreview
          ? `${resident.full_name || "Người dân"} đánh giá ${stars} sao: ${shortPreview} ${orderNote(postId)}`
          : `${resident.full_name || "Người dân"} đánh giá ${stars} sao. ${orderNote(postId)}`,
        metadata: {
          action: "view_collection_rating",
          postId,
          stars,
        },
      });
    } catch (notifyErr) {
      console.error("NOTIFY COLLECTOR RATING ERROR:", notifyErr.message);
    }
    return res.json({
      success: true,
      data: {
        stars: Number(row.stars),
        comment: row.comment || "",
        createdAt: row.created_at,
        collectorRating,
      },
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({ message: "Bạn đã đánh giá đơn này." });
    }
    if (err.code === "42P01") {
      return res.status(500).json({
        message: "Chưa có bảng đánh giá. Hãy chạy file SQL rồi thử lại.",
      });
    }
    return res.status(500).json({ message: err.message });
  }
};

exports.getCollectorRatingSummary = async (req, res) => {
  try {
    const data = await ratingModel.summaryForCollector(req.params.collectorId);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.collectorCancelTransaction = async (req, res) => {
  const collectorId = req.user.id;
  const postId = req.params.id;
  const reason = String(req.body?.reason || "").trim();
  if (!reason) {
    return res
      .status(400)
      .json({ message: "Vui lòng nhập lý do hủy giao dịch" });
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
      return res.status(404).json({ message: "Không tìm thấy đơn thu gom" });
    }
    if (post.collector_id !== collectorId) {
      await client.query("ROLLBACK");
      return res
        .status(403)
        .json({ message: "Bạn không có quyền hủy giao dịch này" });
    }
    const flow = normalizeCollectionStatus(
      post.collection_status || post.status,
    );
    if (flow !== "COLLECTING") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Chỉ hủy được giao dịch đang trong quá trình thu gom",
      });
    }

    const updated = await collectionPostModel.updatePostStatus(client, {
      postId,
      status: "CANCELLED",
      collectorId,
      cancelReason: reason,
    });
    await client.query(
      `
        UPDATE collection_post_offers
        SET status = 'cancelled', updated_at = NOW()
        WHERE post_id = $1::uuid
          AND collector_id = $2::uuid
          AND status = 'accepted'
      `,
      [postId, collectorId],
    );
    const closedConversationIds = await chatModel.closeConversationsForPost(
      client,
      postId,
    );
    await client.query("COMMIT");
    emitConversationsClosed(
      req.app.get("io"),
      closedConversationIds,
      "cancelled",
    );

    const collectorBrief = await userBrief(collectorId);
    await notificationModel.createNotification({
      user_id: post.user_id,
      type: "collector_transaction_cancelled",
      title: "Người thu gom đã hủy giao dịch",
      body: `${personLine(collectorBrief, "Người thu gom")} đã hủy giao dịch. Lý do: ${reason}. ${orderNote(postId)}`,
      metadata: {
        action: "view_collection_post",
        postId,
        collectorName: collectorBrief.full_name || "",
        collectorPhone: collectorBrief.phone || "",
      },
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    await client.query("ROLLBACK");
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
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
          "Không thể xác nhận. Đơn cần ở trạng thái COLLECTING và đã được người thu gom báo hoàn tất",
      });
    }
    const closedConversationIds = await chatModel.closeConversationsForPost(
      client,
      postId,
    );
    await client.query("COMMIT");
    emitConversationsClosed(
      req.app.get("io"),
      closedConversationIds,
      "completed",
    );

    if (updated.collector_id) {
      const owner = await userBrief(ownerId);
      await notificationModel.createNotification({
        user_id: updated.collector_id,
        type: "resident_confirmed_completed",
        title: "Người dân đã xác nhận hoàn tất",
        body: `${personLine(owner, "Người dân")} đã xác nhận giao dịch hoàn tất. ${orderNote(updated.id)}`,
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

exports.shareCollectorLocation = async (req, res) => {
  try {
    const collectorId = req.user.id;
    const postId = req.params.id;
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ message: "Tọa độ không hợp lệ." });
    }
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res.status(403).json({ message: "Tài khoản chưa được duyệt thu gom" });
    }
    const updated = await collectionPostModel.updateCollectorLocation(postId, collectorId, {
      latitude,
      longitude,
    });
    if (!updated) {
      return res.status(400).json({
        message: "Chỉ chia sẻ vị trí khi bạn là người đang thu đơn này.",
      });
    }
    if (updated.justArrived && updated.user_id) {
      const place = String(updated.address || "chỗ hẹn").trim() || "chỗ hẹn";
      try {
        await notificationModel.createNotification({
          user_id: updated.user_id,
          type: "collector_arrived",
          title: "Người thu gom đã đến gần",
          body: `${personLine(collector, "Người thu gom")} đã đến gần ${place}. ${orderNote(postId)}`,
          metadata: {
            action: "view_collector_arrival",
            postId,
            collectorName: collector.full_name || "Người thu gom",
            collectorPhone: collector.phone || "",
            address: place,
          },
        });
      } catch (notifyErr) {
        console.error("ARRIVAL NOTIFY ERROR:", notifyErr);
      }
    }
    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.updateOwnerContact = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const postId = req.params.id;
    const address = String(req.body?.address || "").trim();
    const contactPhone = String(
      req.body?.contactPhone || req.body?.contact_phone || "",
    ).trim();
    if (!address || !contactPhone) {
      return res
        .status(400)
        .json({ message: "Hãy nhập địa chỉ và số điện thoại." });
    }
    const post = await collectionPostModel.findPostById(postId);
    if (!post || post.user_id !== ownerId) {
      return res.status(404).json({ message: "Không tìm thấy đơn thu gom" });
    }
    const flow = normalizeCollectionStatus(post.collection_status || post.status);
    if (flow !== "COLLECTING") {
      return res.status(400).json({
        message: "Chỉ cập nhật địa chỉ và số điện thoại khi đơn đang được thu gom.",
      });
    }
    const updated = await collectionPostModel.updateOwnerContact(postId, ownerId, {
      address,
      contactPhone,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(500).json({ message: err.message });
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
    const summaries = await ratingModel.summariesForCollectors(
      rows.flatMap((row) => [row.collector_id, row.pending_collector_id]),
    );
    const data = rows.map((row) => {
      const summary = summaries[row.collector_id] || { average: null, count: 0 };
      const pending = summaries[row.pending_collector_id] || { average: null, count: 0 };
      return {
        ...row,
        collector_rating_average: summary.average,
        collector_rating_count: summary.count,
        pending_rating_average: pending.average,
        pending_rating_count: pending.count,
      };
    });
    return res.json({ success: true, data, limit, offset });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.hideOwnerTransaction = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const postId = req.params.id;
    const post = await collectionPostModel.findPostById(postId);

    if (!post || post.user_id !== ownerId) {
      return res.status(404).json({ message: "Không tìm thấy đơn thu gom" });
    }

    const flow = normalizeCollectionStatus(
      post.collection_status || post.status,
    );
    if (flow === "CANCELLED" || post.deleted_at) {
      const removed = await collectionPostModel.deleteOwnerCancelledPost(postId, ownerId);
      if (!removed) {
        return res.status(404).json({ message: "Không thể xóa bài đã hủy" });
      }
      return res.json({
        success: true,
        message: "Đã xóa bài khỏi hệ thống",
      });
    }

    if (flow !== "COMPLETED") {
      return res.status(400).json({
        message: "Chỉ xóa được đơn đã hoàn tất hoặc đã hủy khỏi danh sách",
      });
    }

    const hidden = await collectionPostModel.hideFromOwnerHistory(
      postId,
      ownerId,
    );
    if (!hidden) {
      return res.status(404).json({ message: "Không thể ẩn đơn này" });
    }

    return res.json({
      success: true,
      message: "Đã xóa khỏi lịch sử",
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.hideCollectorHistoryItem = async (req, res) => {
  try {
    const collectorId = req.user.id;
    const collector = await getCurrentUser(collectorId);
    if ((collector.collector_status || "none") !== APPROVED_COLLECTOR) {
      return res
        .status(403)
        .json({ message: "Tài khoản chưa được duyệt thu gom" });
    }

    const postId = req.params.id;
    const post = await collectionPostModel.findPostById(postId);

    if (!post || post.collector_id !== collectorId) {
      return res.status(404).json({ message: "Không tìm thấy đơn thu gom" });
    }

    const flow = normalizeCollectionStatus(
      post.collection_status || post.status,
    );
    if (flow !== "COMPLETED") {
      return res.status(400).json({
        message: "Chỉ có thể xóa đơn đã hoàn tất khỏi lịch sử",
      });
    }

    const hidden = await collectionPostModel.hideFromCollectorHistory(
      postId,
      collectorId,
    );
    if (!hidden) {
      return res.status(404).json({ message: "Không thể ẩn đơn này" });
    }

    return res.json({
      success: true,
      message: "Đã xóa khỏi lịch sử",
    });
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
    const rating = await ratingModel.summaryForCollector(collectorId);
    return res.json({
      success: true,
      data: {
        ...data,
        ratingCount: rating.count,
        ratingAverage: rating.average,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
