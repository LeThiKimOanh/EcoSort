import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";

import type { LatLng } from "./collector-map.types";

export type PointType = "SCRAP_BUYER" | "RECYCLING" | "BIN" | "OTHER";

export type CollectionPoint = {
  id: string;
  name: string;
  point_type: PointType;
  address?: string;
  /** Postgres DECIMAL có thể trả về dạng chuỗi. */
  latitude: number | string;
  longitude: number | string;
  phone?: string | null;
  opening_hours?: string | null;
  waste_types?: string[] | null;
  description?: string | null;
  image_url?: string | null;
  distance?: number | string;
};

type IconName = ComponentProps<typeof Ionicons>["name"];

export const POINT_TYPE_META: Record<
  PointType,
  { label: string; icon: IconName; color: string }
> = {
  SCRAP_BUYER: {
    label: "Điểm thu mua phế liệu",
    icon: "storefront",
    color: "#7C3AED",
  },
  RECYCLING: { label: "Trạm tái chế", icon: "sync", color: "#0891B2" },
  BIN: { label: "Thùng rác phân loại", icon: "trash", color: "#475569" },
  OTHER: { label: "Điểm thu gom khác", icon: "location", color: "#A855F7" },
};

export const WASTE_LABELS: Record<string, string> = {
  plastic: "Nhựa",
  paper: "Giấy",
  metal: "Kim loại",
  glass: "Thủy tinh",
  organic: "Hữu cơ",
  electronic: "Điện tử",
  general: "Khác",
};

export function pointMeta(type?: string) {
  return POINT_TYPE_META[type as PointType] ?? POINT_TYPE_META.OTHER;
}

export function pointCoordinate(point: CollectionPoint): LatLng | null {
  const latitude = Number(point.latitude);
  const longitude = Number(point.longitude);
  if (
    point.latitude == null ||
    point.longitude == null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  return { latitude, longitude };
}

export type PointsMapViewProps = {
  points: CollectionPoint[];
  userLocation: LatLng | null;
  radiusKm: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Tăng giá trị này để yêu cầu bản đồ căn lại khung nhìn. */
  fitSignal: number;
  /** Kiểu nền bản đồ: thường hoặc vệ tinh (kèm nhãn đường/địa danh). */
  mapType?: "standard" | "hybrid";
};
