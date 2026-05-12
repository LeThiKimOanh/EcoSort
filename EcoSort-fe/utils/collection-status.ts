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
