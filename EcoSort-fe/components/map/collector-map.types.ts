export type MapPost = {
  id: string;
  title?: string;
  waste_type?: string;
  address?: string;
  quantity_value?: number | string;
  quantity_unit?: string;
  distance?: number | string;
  full_name?: string;
  description?: string | null;
  created_at?: string;
  pickup_date?: string | null;
  pickup_time_from?: string | null;
  pickup_time_to?: string | null;
  image_url?: string;
  images?: string[];
  /** Postgres DECIMAL có thể trả về dạng chuỗi. */
  latitude?: number | string | null;
  longitude?: number | string | null;
};

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type CollectorMapViewProps = {
  posts: MapPost[];
  userLocation: LatLng | null;
  radiusKm: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Tăng giá trị này để yêu cầu bản đồ căn lại khung nhìn. */
  fitSignal: number;
  /** Kiểu nền bản đồ: thường hoặc vệ tinh (kèm nhãn đường/địa danh). */
  mapType?: "standard" | "hybrid";
};

/** Chuyển tọa độ của bài đăng thành số hợp lệ, hoặc null nếu thiếu/sai. */
export function postCoordinate(post: MapPost): LatLng | null {
  const latitude = Number(post.latitude);
  const longitude = Number(post.longitude);
  if (
    post.latitude == null ||
    post.longitude == null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  return { latitude, longitude };
}
