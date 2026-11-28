import { VN_PROVINCES, type VnProvince } from "@/constants/vn-provinces";

export function sortedProvinces() {
  return [...VN_PROVINCES].sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

export function findProvinceById(id: string | null) {
  if (!id) return null;
  return VN_PROVINCES.find((province) => province.id === id) ?? null;
}

/** Tỉnh chứa một toạ độ, theo ranh giới 34 tỉnh sau sắp xếp 2025. */
export function findProvinceAt(latitude: number, longitude: number) {
  for (const province of VN_PROVINCES) {
    const [minLng, minLat, maxLng, maxLat] = province.bbox;
    if (
      longitude < minLng ||
      longitude > maxLng ||
      latitude < minLat ||
      latitude > maxLat
    ) {
      continue;
    }
    if (province.rings.some((ring) => pointInRing(longitude, latitude, ring))) {
      return province;
    }
  }
  return null;
}

export function regionForProvince(province: VnProvince) {
  const [minLng, minLat, maxLng, maxLat] = province.bbox;
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.28, 0.35),
    longitudeDelta: Math.max((maxLng - minLng) * 1.28, 0.35),
  };
}

/** Độ rộng khung nhìn đủ bao bán kính quanh một điểm. */
export function deltaForRadius(km: number) {
  return Math.max((km / 111) * 2.6, 0.01);
}

function pointInRing(lng: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const crosses =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}
