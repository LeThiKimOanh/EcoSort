import api from "../constants/api";

/** Điểm thu gom cố định (do admin quản lý) đang hoạt động quanh một vị trí. */
export const getNearbyCollectionPoints = async (
  latitude: number,
  longitude: number,
  radiusKm?: number,
  wasteType?: string,
) => {
  const res = await api.get("/collection-points/nearby", {
    params: {
      latitude,
      longitude,
      ...(radiusKm ? { radiusKm } : {}),
      ...(wasteType ? { wasteType } : {}),
    },
  });
  return res.data;
};
