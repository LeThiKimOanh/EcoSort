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

import CollectorMapView from "@/components/map/CollectorMapView";
import MapTypeToggle, { type MapKind } from "@/components/map/MapTypeToggle";
import PostMapDialog from "@/components/map/PostMapDialog";
import {
  postCoordinate,
  type LatLng,
  type MapPost,
} from "@/components/map/collector-map.types";
import { useProfileContext } from "@/contexts/profile-context";
import { getMapCollectionPosts } from "@/services/collection_post.service";

type LoadState = "locating" | "loading" | "ready" | "denied" | "error";

const RADIUS_OPTIONS = [1, 3, 5, 10, 30];

export default function CollectorMapScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();

  const [posts, setPosts] = useState<MapPost[]>([]);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("locating");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const [wasteFilter, setWasteFilter] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<MapKind>("standard");

  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  const load = useCallback(
    async (radius: number, relocate: boolean) => {
      if (!isApprovedCollector) return;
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
        const res = await getMapCollectionPosts(
          origin.latitude,
          origin.longitude,
          radius,
        );
        setPosts(Array.isArray(res.data) ? res.data : []);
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
    [isApprovedCollector, userLocation],
  );

  useFocusEffect(
    useCallback(() => {
      load(radiusKm, !userLocation);
      // Chỉ tải lại khi màn hình được focus; đổi bán kính xử lý ở onChangeRadius.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isApprovedCollector]),
  );

  const onChangeRadius = (km: number) => {
    if (km === radiusKm) return;
    setRadiusKm(km);
    load(km, false);
  };

  const wasteTypes = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      if (p.waste_type) set.add(p.waste_type);
    });
    return Array.from(set);
  }, [posts]);

  const visiblePosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          postCoordinate(p) && (!wasteFilter || p.waste_type === wasteFilter),
      ),
    [posts, wasteFilter],
  );

  const selected = useMemo(
    () => visiblePosts.find((p) => p.id === selectedId) ?? null,
    [visiblePosts, selectedId],
  );

  const openDetail = (post: MapPost) => {
    router.push({
      pathname: "/collection_post/[id]",
      params: { id: String(post.id) },
    });
  };

  if (!isApprovedCollector) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.centerBox}>
          <Ionicons name="shield-outline" size={44} color="#94A3B8" />
          <Text style={styles.stateTitle}>Cần tài khoản thu gom</Text>
          <Text style={styles.stateSub}>
            Chỉ người thu gom đã được admin duyệt mới xem được bản đồ yêu cầu.
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => router.back()}>
            <Text style={styles.primaryBtnText}>Quay lại</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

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
          <Text style={styles.headerTitle}>Bản đồ yêu cầu</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {loadState === "ready"
              ? `${visiblePosts.length} yêu cầu trong ${radiusKm} km`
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
          <CollectorMapView
            posts={visiblePosts}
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

            {wasteTypes.length > 1 && (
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
                    Tất cả loại
                  </Text>
                </TouchableOpacity>
                {wasteTypes.map((t) => (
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
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {busy && (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color="#10B981" />
            <Text style={styles.loadingText}>
              {loadState === "locating"
                ? "Đang lấy vị trí GPS..."
                : "Đang tìm yêu cầu..."}
            </Text>
          </View>
        )}

        {loadState === "ready" && visiblePosts.length === 0 && (
          <View style={styles.emptyPill}>
            <Text style={styles.emptyText}>
              Chưa có yêu cầu trong {radiusKm} km. Thử tăng bán kính.
            </Text>
          </View>
        )}

        <PostMapDialog
          post={selected}
          onClose={() => setSelectedId(null)}
          onOpenDetail={(post) => {
            setSelectedId(null);
            openDetail(post);
          }}
        />

        {loadState === "denied" && (
          <View style={styles.centerBox}>
            <Ionicons name="location-outline" size={40} color="#F59E0B" />
            <Text style={styles.stateTitle}>Cần quyền vị trí</Text>
            <Text style={styles.stateSub}>
              Bật định vị để xem các yêu cầu thu gom quanh bạn trên bản đồ.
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
