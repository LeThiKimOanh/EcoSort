import api from "../constants/api";

export const binWaste = async (scanId: number) => {
  const res = await api.post("/waste-action/bin", {
    scanId,
  });

  return res.data;
};

export const postWaste = async (scanId: number) => {
  const res = await api.post("/waste-action/post", {
    scanId,
  });

  return res.data;
};
