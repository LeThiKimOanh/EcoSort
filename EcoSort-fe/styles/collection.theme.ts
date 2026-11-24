/** Eco / scan-inspired palette for Thu gom */
export const COLLECTION = {
  green: "#087653",
  greenDark: "#173C2D",
  greenMid: "#28734D",
  greenSoft: "#58806A",
  greenPale: "#E4F2E8",
  greenMist: "#DCEBDD",
  accent: "#12A06A",
  bg: "#F8F9FA",
  surface: "#FFFFFF",
  text: "#173C2D",
  muted: "#6B7F72",
  soft: "#A3B5A8",
  border: "#E5EBE6",
  borderLight: "#F1F5F2",
  warning: "#B45309",
  warningBg: "#FFF7ED",
  danger: "#B91C1C",
  dangerBg: "#FFF1F2",
  info: "#1D4ED8",
  infoBg: "#EFF6FF",
  shadow: {
    shadowColor: "#0D3927",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
} as const;

export const COLLECTION_STATUS = {
  WAITING_COLLECTOR: {
    color: "#B45309",
    bg: "#FFF7ED",
    dot: "#F59E0B",
    label: "Chờ người nhận",
  },
  COLLECTING: {
    color: "#1D4ED8",
    bg: "#EFF6FF",
    dot: "#3B82F6",
    label: "Đang thu gom",
  },
  COMPLETED: {
    color: "#087653",
    bg: "#E4F2E8",
    dot: "#12A06A",
    label: "Hoàn tất",
  },
  CANCELLED: {
    color: "#B91C1C",
    bg: "#FFF1F2",
    dot: "#F43F5E",
    label: "Đã hủy",
  },
} as const;
