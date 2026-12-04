/** Canonical collection workflow (DB + API). Legacy values are normalized at the UI edge. */
export type CollectionFlowStatus =
  | "WAITING_COLLECTOR"
  | "COLLECTING"
  | "COMPLETED"
  | "CANCELLED";

export const COLLECTION_FLOW_STATUS_LABELS: Record<
  CollectionFlowStatus,
  string
> = {
  WAITING_COLLECTOR: "Chờ người nhận",
  COLLECTING: "Đang thu gom",
  COMPLETED: "Đã hoàn tất",
  CANCELLED: "Đã hủy",
};

export function normalizeCollectionFlowStatus(
  raw?: string | null,
): CollectionFlowStatus {
  const s = String(raw ?? "")
    .trim()
    .toUpperCase();
  switch (s) {
    case "WAITING_COLLECTOR":
    case "OPEN":
    case "PENDING_USER_CONFIRM":
      return "WAITING_COLLECTOR";
    case "COLLECTING":
    case "ASSIGNED":
    case "COLLECTED":
      return "COLLECTING";
    case "COMPLETED":
      return "COMPLETED";
    case "CANCELLED":
    case "REJECTED":
      return "CANCELLED";
    default:
      return "WAITING_COLLECTOR";
  }
}

export function collectionFlowStatusLabel(raw?: string | null): string {
  const key = normalizeCollectionFlowStatus(raw);
  return COLLECTION_FLOW_STATUS_LABELS[key];
}

const WASTE_TYPE_LABELS: Record<string, string> = {
  plastic: "Nhựa",
  nhua: "Nhựa",
  paper: "Giấy",
  giay: "Giấy",
  metal: "Kim loại",
  "kim loai": "Kim loại",
  glass: "Thủy tinh",
  "thuy tinh": "Thủy tinh",
  organic: "Hữu cơ",
  "huu co": "Hữu cơ",
  hazardous: "Rác thải nguy hại",
  "rac thai nguy hai": "Rác thải nguy hại",
  electronic: "Rác thải điện tử",
  "dien tu": "Rác thải điện tử",
  "rac thai dien tu": "Rác thải điện tử",
  "electronic waste": "Rác thải điện tử",
  other: "Khác",
  khac: "Khác",
  general: "Khác",
  "food waste": "Rác thải thực phẩm",
  "rac thai thuc pham": "Rác thải thực phẩm",
  "plastic bottle": "Chai nhựa",
  "chai nhua": "Chai nhựa",
  "glass bottle": "Chai thủy tinh",
  "chai thuy tinh": "Chai thủy tinh",
  cardboard: "Bìa carton",
  carton: "Carton",
  battery: "Pin",
};

export function wasteTypeLabelVi(value?: string | null) {
  const key = String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("vi")
    .trim();
  if (!key) return "Chưa phân loại";
  return WASTE_TYPE_LABELS[key] || String(value);
}
