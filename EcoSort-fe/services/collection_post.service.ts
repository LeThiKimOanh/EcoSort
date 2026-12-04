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

export const getCollectionPostById = async (id: string) => {
  const res = await api.get(`/collection-posts/${id}`);
  const body = res.data as { data?: unknown; success?: boolean };
  if (body && typeof body === "object" && "data" in body && body.data != null) {
    return body.data;
  }
  return res.data;
};

/** Bản đồ yêu cầu thu gom — chỉ collector đã duyệt (BE kiểm tra). */
export const getMapCollectionPosts = async (
  latitude: number,
  longitude: number,
  radiusKm?: number,
) => {
  const res = await api.get("/collection-posts/map", {
    params: { latitude, longitude, ...(radiusKm ? { radiusKm } : {}) },
  });
  return res.data;
};

export const getMyCollectionPosts = async () => {
  const res = await api.get("/collection-posts/me");

  return res.data;
};

export const likeCollectionPost = async (id: string) => {
  const res = await api.post(`/collection-posts/${id}/like`);

  return res.data;
};
export const commentCollectionPost = async (id: string, content: string) => {
  const res = await api.post(`/collection-posts/${id}/comment`, {
    content,
  });

  return res.data;
};

export const deleteCollectionPostComment = async (
  postId: string,
  commentId: string,
) => {
  const res = await api.delete(
    `/collection-posts/${postId}/comments/${commentId}`,
  );
  return res.data;
};

export const updateMyCollectionPost = async (postId: string, data: any) => {
  const res = await api.patch(`/collection-posts/${postId}`, data);
  return res.data;
};

export const softDeleteMyCollectionPost = async (postId: string) => {
  const res = await api.post(`/collection-posts/${postId}/soft-delete`);
  return res.data;
};

export const restoreMyCollectionPost = async (postId: string) => {
  const res = await api.post(`/collection-posts/${postId}/restore`);
  return res.data;
};

export const getCollectionPostComments = async (id: string) => {
  const res = await api.get(`/collection-posts/${id}/comments`);

  return res.data;
};
export const shareCollectionPost = async (id: string) => {
  const res = await api.post(`/collection-posts/${id}/share`);

  return res.data;
};
export const getNearbyCollectionPosts = async (
  latitude: number,
  longitude: number,
  radiusKm?: number,
) => {
  const res = await api.get("/collection-posts/nearby", {
    params: {
      latitude,
      longitude,
      ...(radiusKm ? { radiusKm } : {}),
    },
  });

  return res.data;
};

export const createCollectionOffer = async (
  postId: string,
  message?: string,
) => {
  const res = await api.post(`/collection-posts/${postId}/offers`, {
    message: message ?? "",
  });
  return res.data;
};

export const getMyCollectionOffers = async () => {
  const res = await api.get("/collection-posts/collector/offers");
  return res.data;
};

export const deleteMyCollectionOffer = async (offerId: string) => {
  const res = await api.delete(`/collection-posts/collector/offers/${offerId}`);
  return res.data;
};

export const cancelMyCollectionOffer = async (offerId: string) => {
  const res = await api.post(
    `/collection-posts/collector/offers/${offerId}/cancel`,
  );
  return res.data;
};

export const rejectCollectionOffer = async (offerId: string) => {
  const res = await api.post(`/collection-posts/offers/${offerId}/reject`);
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

export const acceptCollectionOffer = async (
  offerId: string,
  payload?: {
    contactPhone?: string;
    paymentMethod?: string;
  },
) => {
  const res = await api.post(
    `/collection-posts/offers/${offerId}/accept`,
    payload ?? {},
  );
  return res.data;
};

export const cancelMyCollectionPost = async (
  postId: string,
  reason?: string,
) => {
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

export const collectorCompletePost = async (
  postId: string,
  payload: {
    lines: { materialId: number; unit: string; weight: number; price: number }[];
    imageUri: string;
  },
) => {
  const form = new FormData();
  form.append("lines", JSON.stringify(payload.lines));
  form.append("image", {
    uri: payload.imageUri,
    name: "can-phieu.jpg",
    type: "image/jpeg",
  } as unknown as Blob);
  const res = await api.post(`/collection-posts/${postId}/collector-complete`, form);
  return res.data;
};

export const getCollectionReceipt = async (postId: string) => {
  const res = await api.get(`/collection-posts/${postId}/receipt`);
  return res.data;
};

export const submitCollectionRating = async (
  postId: string,
  payload: { stars: number; comment?: string },
) => {
  const res = await api.post(`/collection-posts/${postId}/rating`, payload);
  return res.data;
};

export const getCollectorRatingSummary = async (collectorId: string) => {
  const res = await api.get(`/collection-posts/collectors/${collectorId}/rating`);
  return res.data;
};

export const collectorCancelTransaction = async (
  postId: string,
  reason: string,
) => {
  const res = await api.post(`/collection-posts/${postId}/collector-cancel`, {
    reason,
  });
  return res.data;
};

export const shareCollectorLocation = async (
  postId: string,
  latitude: number,
  longitude: number,
) => {
  const res = await api.post(`/collection-posts/${postId}/collector-location`, {
    latitude,
    longitude,
  });
  return res.data;
};

export const updateOwnerContact = async (
  postId: string,
  payload: { address: string; contactPhone: string },
) => {
  const res = await api.patch(`/collection-posts/${postId}/owner-contact`, payload);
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

export const deleteMyHistoryPost = async (postId: string) => {
  const res = await api.delete(`/collection-posts/me/history/${postId}`);
  return res.data;
};

export const hideOwnerTransaction = async (postId: string) => {
  const res = await api.delete(`/collection-posts/me/transactions/${postId}`);
  return res.data;
};

export const hideCollectorHistoryItem = async (postId: string) => {
  const res = await api.delete(`/collection-posts/collector/history/${postId}`);
  return res.data;
};
