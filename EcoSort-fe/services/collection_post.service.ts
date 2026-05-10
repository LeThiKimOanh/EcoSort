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
) => {
  const res = await api.get(
    `/collection-posts/nearby?latitude=${latitude}&longitude=${longitude}`,
  );

  return res.data;
};
