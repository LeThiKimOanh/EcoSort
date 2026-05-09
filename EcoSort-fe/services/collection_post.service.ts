// services/collection_post.service.ts

import api from "../constants/api";

/* =========================
   CREATE POST
========================= */
export const createCollectionPost = async (data: any) => {
  const res = await api.post("/collection-posts", data);

  return res.data;
};

/* =========================
   GET ALL POSTS
========================= */
export const getCollectionPosts = async () => {
  const res = await api.get("/collection-posts");

  return res.data;
};

/* =========================
   GET DETAIL
========================= */
export const getCollectionPostById = async (id: string) => {
  const res = await api.get(`/collection-posts/${id}`);

  return res.data;
};

/* =========================
   GET MY POSTS
========================= */
export const getMyCollectionPosts = async () => {
  const res = await api.get("/collection-posts/me");

  return res.data;
};

/* =========================
   LIKE / UNLIKE
========================= */
export const likeCollectionPost = async (id: string) => {
  const res = await api.post(`/collection-posts/${id}/like`);

  return res.data;
};

/* =========================
   CREATE COMMENT
========================= */
export const commentCollectionPost = async (id: string, content: string) => {
  const res = await api.post(`/collection-posts/${id}/comment`, {
    content,
  });

  return res.data;
};

/* =========================
   GET COMMENTS
========================= */
export const getCollectionPostComments = async (id: string) => {
  const res = await api.get(`/collection-posts/${id}/comments`);

  return res.data;
};

/* =========================
   SHARE POST
========================= */
export const shareCollectionPost = async (id: string) => {
  const res = await api.post(`/collection-posts/${id}/share`);

  return res.data;
};

export const createCollectionOffer = async (postId: string, message?: string) => {
  const res = await api.post(`/collection-posts/${postId}/offers`, {
    message: message ?? "",
  });
  return res.data;
};

export const getPostOffersForOwner = async (postId: string) => {
  const res = await api.get(`/collection-posts/${postId}/offers`);
  return res.data;
};

export const getOfferDetailForOwner = async (offerId: string) => {
  const res = await api.get(`/collection-posts/offers/${offerId}`);
  return res.data;
};

export const acceptCollectionOffer = async (offerId: string, payload?: {
  contactPhone?: string;
  paymentMethod?: string;
}) => {
  const res = await api.post(`/collection-posts/offers/${offerId}/accept`, payload ?? {});
  return res.data;
};

export const cancelMyCollectionPost = async (postId: string, reason?: string) => {
  const res = await api.post(`/collection-posts/${postId}/cancel`, {
    reason: reason ?? "",
  });
  return res.data;
};

export const getCollectorAssignedPosts = async () => {
  const res = await api.get("/collection-posts/collector/assigned");
  return res.data;
};

export const getCollectorHistory = async (status?: string) => {
  const res = await api.get("/collection-posts/collector/history", {
    params: status ? { status } : undefined,
  });
  return res.data;
};

export const getCollectorSummary = async () => {
  const res = await api.get("/collection-posts/collector/summary");
  return res.data;
};

export const collectorCompletePost = async (postId: string) => {
  const res = await api.post(`/collection-posts/${postId}/collector-complete`);
  return res.data;
};

export const getOwnerTransactions = async () => {
  const res = await api.get("/collection-posts/me/transactions");
  return res.data;
};

export const ownerConfirmCompleted = async (postId: string) => {
  const res = await api.post(`/collection-posts/${postId}/confirm-complete`);
  return res.data;
};
