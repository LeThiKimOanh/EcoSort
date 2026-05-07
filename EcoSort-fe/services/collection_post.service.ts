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
