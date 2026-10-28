import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";

import type { LatLng } from "./collector-map.types";
import PointDialog from "./PointDialog";
import MapTypeToggle, { type MapKind } from "./MapTypeToggle";
import PointsMapView from "./PointsMapView";
import {
  POINT_TYPE_META,
  WASTE_LABELS,
  pointCoordinate,
  type CollectionPoint,
  type PointType,
} from "./points-map.types";
import { getNearbyCollectionPoints } from "@/services/collection_point.service";

type LoadState = "locating" | "loading" | "ready" | "denied" | "error";

const RADIUS_OPTIONS = [1, 3, 5, 10, 30];
const LEGEND_TYPES: PointType[] = ["SCRAP_BUYER", "RECYCLING", "BIN"];

/** Bản đồ "Khám phá" cho người dân: điểm thu gom cố định do admin quản lý. */
export default function PointsMapScreen() {
  const router = useRouter();

  const [points, setPoints] = useState<CollectionPoint[]>([]);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("locating");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const [wasteFilter, setWasteFilter] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<MapKind>("standard");

  const load = useCallback(
    async (radius: number, relocate: boolean) => {
      try {
        setErrorMsg(null);

        let origin = userLocation;
        if (relocate || !origin) {
          setLoadState("locating");
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== "granted") {
            setLoadState("denied");
            return;
          }
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          origin = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setUserLocation(origin);
        }

        setLoadState("loading");
        const res = await getNearbyCollectionPoints(
          origin.latitude,
          origin.longitude,
          radius,
        );
        setPoints(Array.isArray(res.data) ? res.data : []);
        setSelectedId(null);
        setLoadState("ready");
        setFitSignal((n) => n + 1);
      } catch (e: unknown) {
        const axiosMsg = (e as { response?: { data?: { message?: string } } })
          ?.response?.data?.message;
        const isGps =
          e instanceof Error && /location|gps|position/i.test(e.message);
        setErrorMsg(
          axiosMsg ||
            (isGps
              ? "Không lấy được vị trí GPS. Bật định vị và thử lại."
              : "Lỗi mạng hoặc máy chủ. Kiểm tra kết nối."),
        );
        setLoadState("error");
      }
    },
    [userLocation],
  );

  useFocusEffect(
    useCallback(() => {
      load(radiusKm, !userLocation);
      // Chỉ tải lại khi màn hình được focus; đổi bán kính xử lý ở onChangeRadius.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const onChangeRadius = (km: number) => {
    if (km === radiusKm) return;
    setRadiusKm(km);
    load(km, false);
  };

  const wasteOptions = useMemo(() => {
    const set = new Set<string>();
    points.forEach((p) => (p.waste_types ?? []).forEach((t) => set.add(t)));
    return Array.from(set);
  }, [points]);

  const visiblePoints = useMemo(
    () =>
      points.filter(
        (p) =>
          pointCoordinate(p) &&
          (!wasteFilter || (p.waste_types ?? []).includes(wasteFilter)),
      ),
    [points, wasteFilter],
  );

  const selected = useMemo(
    () => visiblePoints.find((p) => p.id === selectedId) ?? null,
    [visiblePoints, selectedId],
  );

  const busy = loadState === "locating" || loadState === "loading";
  const showMap = loadState === "ready" || loadState === "loading";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <LinearGradient colors={["#059669", "#10B981"]} style={styles.header}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Điểm thu gom quanh bạn</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {loadState === "ready"
              ? `${visiblePoints.length} điểm trong ${radiusKm} km`
              : "Đang tải..."}
          </Text>
        </View>
        <Pressable
          style={styles.iconBtn}
          onPress={() => load(radiusKm, true)}
          disabled={busy}
        >
          <Ionicons name="locate-outline" size={20} color="#fff" />
        </Pressable>
      </LinearGradient>

      <View style={styles.body}>
        {showMap && (
          <PointsMapView
            points={visiblePoints}
            userLocation={userLocation}
            radiusKm={radiusKm}
            selectedId={selectedId}
            onSelect={setSelectedId}
            fitSignal={fitSignal}
            mapType={mapKind}
          />
        )}

        {showMap && (
          <MapTypeToggle value={mapKind} onChange={setMapKind} bottom={16} />
        )}

        {showMap && (
          <View style={styles.chipsWrap} pointerEvents="box-none">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {RADIUS_OPTIONS.map((km) => (
                <TouchableOpacity
                  key={km}
                  style={[styles.chip, km === radiusKm && styles.chipActive]}
                  onPress={() => onChangeRadius(km)}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.chipText,
                      km === radiusKm && styles.chipTextActive,
                    ]}
                  >
                    {km} km
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {wasteOptions.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                <TouchableOpacity
                  style={[styles.chip, !wasteFilter && styles.chipActive]}
                  onPress={() => setWasteFilter(null)}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.chipText,
                      !wasteFilter && styles.chipTextActive,
                    ]}
                  >
                    Tất cả loại rác
                  </Text>
                </TouchableOpacity>
                {wasteOptions.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.chip,
                      wasteFilter === t && styles.chipActive,
                    ]}
                    onPress={() => setWasteFilter(t)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        wasteFilter === t && styles.chipTextActive,
                      ]}
                    >
                      {WASTE_LABELS[t] ?? t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {showMap && (
          <View style={styles.legend} pointerEvents="none">
            {LEGEND_TYPES.map((type) => {
              const meta = POINT_TYPE_META[type];
              return (
                <View key={type} style={styles.legendRow}>
                  <View
                    style={styles.legendDot}
                  >
                    <Ionicons name={meta.icon} size={10} color="#fff" />
                  </View>
                  <Text style={styles.legendText}>{meta.label}</Text>
                </View>
              );
            })}
          </View>
        )}

        {busy && (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color="#10B981" />
            <Text style={styles.loadingText}>
              {loadState === "locating"
                ? "Đang lấy vị trí GPS..."
                : "Đang tìm điểm thu gom..."}
            </Text>
          </View>
        )}

        {loadState === "ready" && visiblePoints.length === 0 && (
          <View style={styles.emptyPill}>
            <Text style={styles.emptyText}>
              Chưa có điểm thu gom trong {radiusKm} km
              {wasteFilter ? " cho loại rác này" : ""}. Thử tăng bán kính.
            </Text>
          </View>
        )}

        <PointDialog point={selected} onClose={() => setSelectedId(null)} />

        {loadState === "denied" && (
          <View style={styles.centerBox}>
            <Ionicons name="location-outline" size={40} color="#F59E0B" />
            <Text style={styles.stateTitle}>Cần quyền vị trí</Text>
            <Text style={styles.stateSub}>
              Bật định vị để xem các điểm thu gom quanh bạn trên bản đồ.
            </Text>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => Linking.openSettings()}
            >
              <Text style={styles.primaryBtnText}>Mở cài đặt</Text>
            </Pressable>
            <Pressable
              style={styles.ghostBtn}
              onPress={() => load(radiusKm, true)}
            >
              <Text style={styles.ghostBtnText}>Thử lại</Text>
            </Pressable>
          </View>
        )}

        {loadState === "error" && (
          <View style={styles.centerBox}>
            <Ionicons name="cloud-offline-outline" size={40} color="#94A3B8" />
            <Text style={styles.stateTitle}>Không tải được dữ liệu</Text>
            <Text style={styles.stateSub}>{errorMsg}</Text>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => load(radiusKm, true)}
            >
              <Text style={styles.primaryBtnText}>Thử lại</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#ECFDF5" },
  body: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: { flex: 1, minWidth: 0 },
  headerTitle: { color: "#fff", fontSize: 17, fontWeight: "800" },
  headerSub: { color: "rgba(255,255,255,0.88)", fontSize: 11, marginTop: 1 },

  chipsWrap: { position: "absolute", top: 8, left: 0, right: 0, gap: 6 },
  chipsRow: { paddingHorizontal: 12, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    elevation: 2,
  },
  chipActive: { backgroundColor: "#10B981", borderColor: "#10B981" },
  chipText: { fontSize: 12, fontWeight: "700", color: "#065F46" },
  chipTextActive: { color: "#fff" },

  legend: {
    position: "absolute",
    left: 12,
    bottom: 16,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
    elevation: 3,
  },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  legendText: { fontSize: 11, fontWeight: "600", color: "#334155" },

  loadingPill: {
    position: "absolute",
    top: 96,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    elevation: 3,
  },
  loadingText: { fontSize: 12, color: "#334155", fontWeight: "600" },
  emptyPill: {
    position: "absolute",
    top: 96,
    alignSelf: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    elevation: 3,
    maxWidth: "88%",
  },
  emptyText: { fontSize: 12, color: "#475569", textAlign: "center" },

  centerBox: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "#ECFDF5",
  },
  stateTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  stateSub: {
    marginTop: 8,
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: "#10B981",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  ghostBtn: { marginTop: 10, paddingVertical: 10 },
  ghostBtnText: { color: "#059669", fontWeight: "600", fontSize: 14 },
});
