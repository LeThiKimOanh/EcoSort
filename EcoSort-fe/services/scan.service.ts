import api from "@/constants/api";

export type ScanHistoryItem = {
  id: number;
  imageUrl: string;
  confidence: number;
  matchPercentage: number;
  itemName: string;
  category: string;
  categoryDisplayName?: string;
  categoryId?: number | null;
  scrapMaterialId?: number | null;
  wasteItemId?: number | null;
  type: string;
  action: string;
  co2Saved?: string;
  waterSaved?: string;
  decomposeTime?: string;
  actionType: "BINNED" | "POSTED" | null;
  actionStatus?: string | null;
  createdAt: string;
};

export type ScanHistoryResponse = {
  success: boolean;
  total: number;
  data: ScanHistoryItem[];
};

export const getScanHistory = async (params?: {
  limit?: number;
  offset?: number;
}) => {
  const res = await api.get<ScanHistoryResponse>("/scan/history", { params });
  return res.data;
};

export const deleteScanHistoryItem = async (id: number) => {
  const res = await api.delete(`/scan/history/${id}`);
  return res.data;
};
