import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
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

import {
  createCollectionOffer,
  getNearbyCollectionPosts,
} from "@/services/collection_post.service";
import { useProfileContext } from "@/contexts/profile-context";

type NearbyPost = {
  id: string;
  title?: string;
  caption?: string;
  waste_type?: string;
  address?: string;
  quantity_value?: number;
  quantity_unit?: string;
  image_url?: string;
  images?: string[];
  distance?: number | string;
  full_name?: string;
};

type LoadState = "idle" | "locating" | "loading" | "ready" | "denied" | "error";

function postImage(post: NearbyPost) {
  if (Array.isArray(post.images) && post.images[0]) return post.images[0];
  return post.image_url;
}

function formatDistance(km?: number | string) {
  const n = Number(km);
  if (!Number.isFinite(n)) return "Gần bạn";
  if (n < 1) return `${Math.round(n * 1000)} m`;
  return `${n.toFixed(1)} km`;
}

export default function CollectorNearbyScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();
  const [posts, setPosts] = useState<NearbyPost[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [coordsLabel, setCoordsLabel] = useState<string>("");

  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  const fetchNearby = useCallback(
    async (silent = false) => {
      if (!isApprovedCollector) return;

      try {
        if (!silent) setLoadState("locating");
        setErrorMsg(null);

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setLoadState("denied");
          setPosts([]);
          return;
        }

        setLoadState("loading");
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const { latitude, longitude } = position.coords;
        setCoordsLabel(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);

        const res = await getNearbyCollectionPosts(latitude, longitude);
        setPosts(Array.isArray(res.data) ? res.data : []);
        setLoadState("ready");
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
        setPosts([]);
      } finally {
        setRefreshing(false);
      }
    },
    [isApprovedCollector],
  );

  useFocusEffect(
    useCallback(() => {
      if (!isApprovedCollector) return;
      fetchNearby(true);
    }, [fetchNearby, isApprovedCollector]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchNearby(true);
  };

  const handleOffer = async (post: NearbyPost) => {
    try {
      setOfferingId(post.id);
      await createCollectionOffer(post.id);
      Alert.alert(
        "Đã gửi yêu cầu",
        "Người dân sẽ xem và phản hồi offer của bạn.",
      );
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không gửi được yêu cầu nhận đơn";
      Alert.alert("Lỗi", msg);
    } finally {
      setOfferingId(null);
    }
  };

  const openDetail = (post: NearbyPost) => {
    router.push({
      pathname: "/collection_post/[id]",
      params: { id: String(post.id) },
    });
  };

  if (!isApprovedCollector) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.blockedWrap}>
          <Ionicons name="shield-outline" size={44} color="#94A3B8" />
          <Text style={styles.blockedTitle}>Cần tài khoản thu gom</Text>
          <Text style={styles.blockedSub}>
            Chỉ người thu gom đã được admin duyệt mới xem yêu cầu gần bạn.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push("/collector-register")}
          >
            <Text style={styles.primaryBtnText}>Đăng ký thu gom</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={() => router.back()}>
            <Text style={styles.ghostBtnText}>Quay lại</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const renderItem = ({ item }: { item: NearbyPost }) => {
    const img = postImage(item);
    const busy = offeringId === item.id;

    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => openDetail(item)}
      >
        {img ? (
          <Image source={{ uri: img }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.cardImagePlaceholder]}>
            <Ionicons name="cube-outline" size={28} color="#94A3B8" />
          </View>
        )}

        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title || "Yêu cầu thu gom"}
            </Text>
            <View style={styles.distBadge}>
              <Ionicons name="navigate" size={11} color="#059669" />
              <Text style={styles.distText}>
                {formatDistance(item.distance)}
              </Text>
            </View>
          </View>

          {!!item.caption && (
            <Text style={styles.caption} numberOfLines={2}>
              {item.caption}
            </Text>
          )}

          <View style={styles.metaRow}>
            <Ionicons name="leaf-outline" size={12} color="#059669" />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.waste_type}
              {item.quantity_value != null
                ? ` · ${item.quantity_value} ${item.quantity_unit || ""}`
                : ""}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={12} color="#64748B" />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.address || "Chưa có địa chỉ"}
            </Text>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.ownerChip}>
              <Ionicons name="person-outline" size={11} color="#475569" />
              <Text style={styles.ownerText} numberOfLines={1}>
                {item.full_name || "Người dân"}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.offerBtn, busy && styles.offerBtnBusy]}
              onPress={() => handleOffer(item)}
              disabled={busy}
              activeOpacity={0.85}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="hand-left-outline" size={14} color="#fff" />
                  <Text style={styles.offerBtnText}>Nhận đơn</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Pressable>
    );
  };

  const showList =
    loadState === "ready" || (loadState === "error" && posts.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <LinearGradient colors={["#059669", "#10B981"]} style={styles.header}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Gần bạn</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {coordsLabel
              ? `GPS: ${coordsLabel}`
              : "Yêu cầu thu gom theo vị trí"}
          </Text>
        </View>
        <Pressable
          style={styles.refreshBtn}
          onPress={() => router.push("/collector_map")}
        >
          <Ionicons name="map-outline" size={20} color="#fff" />
        </Pressable>
        <Pressable
          style={styles.refreshBtn}
          onPress={() => fetchNearby()}
          disabled={loadState === "locating" || loadState === "loading"}
        >
          <Ionicons name="locate-outline" size={20} color="#fff" />
        </Pressable>
      </LinearGradient>

      {loadState === "ready" && (
        <View style={styles.summaryBar}>
          <Text style={styles.summaryMain}>
            {posts.length} yêu cầu trong bán kính 30 km
          </Text>
          <Text style={styles.summarySub}>Chỉ hiện đơn chờ người nhận</Text>
        </View>
      )}

      {loadState === "denied" && (
        <View style={styles.stateBox}>
          <Ionicons name="location-outline" size={40} color="#F59E0B" />
          <Text style={styles.stateTitle}>Cần quyền vị trí</Text>
          <Text style={styles.stateSub}>
            Bật định vị để xem các yêu cầu thu gom gần bạn nhất.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.primaryBtnText}>Mở cài đặt</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={() => fetchNearby()}>
            <Text style={styles.ghostBtnText}>Thử lại</Text>
          </Pressable>
        </View>
      )}

      {(loadState === "locating" || loadState === "loading") && !refreshing && (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.stateSub}>
            {loadState === "locating"
              ? "Đang lấy vị trí GPS..."
              : "Đang tìm yêu cầu gần bạn..."}
          </Text>
        </View>
      )}

      {loadState === "error" && !showList && (
        <View style={styles.stateBox}>
          <Ionicons name="cloud-offline-outline" size={40} color="#94A3B8" />
          <Text style={styles.stateTitle}>Không tải được dữ liệu</Text>
          <Text style={styles.stateSub}>{errorMsg}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => fetchNearby()}>
            <Text style={styles.primaryBtnText}>Thử lại</Text>
          </Pressable>
        </View>
      )}

      {showList && (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            posts.length === 0 ? styles.listEmpty : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#10B981"
            />
          }
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <View style={styles.emptyInline}>
              <Ionicons name="search-outline" size={36} color="#94A3B8" />
              <Text style={styles.emptyTitle}>Chưa có yêu cầu gần đây</Text>
              <Text style={styles.emptySub}>
                Kéo xuống để làm mới hoặc thử di chuyển sang khu vực khác.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#ECFDF5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  headerSub: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 10,
    marginTop: 1,
  },
  summaryBar: {
    backgroundColor: "#fff",
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  summaryMain: {
    fontSize: 13,
    fontWeight: "700",
    color: "#065F46",
  },
  summarySub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 24,
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    minHeight: 108,
  },
  cardPressed: {
    opacity: 0.95,
  },
  cardImage: {
    width: 96,
    minHeight: 108,
    backgroundColor: "#E2E8F0",
  },
  cardImagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: 0,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  distBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  distText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#059669",
  },
  caption: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 3,
    lineHeight: 15,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    color: "#475569",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 6,
  },
  ownerChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  ownerText: {
    fontSize: 10,
    color: "#475569",
    fontWeight: "600",
  },
  offerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#10B981",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    minWidth: 88,
    justifyContent: "center",
  },
  offerBtnBusy: {
    opacity: 0.85,
  },
  offerBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  sep: {
    height: 8,
  },
  stateBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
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
  emptyInline: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  emptySub: {
    marginTop: 6,
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
  },
  blockedWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  blockedTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  blockedSub: {
    marginTop: 8,
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 21,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: "#10B981",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  ghostBtn: {
    marginTop: 10,
    paddingVertical: 10,
  },
  ghostBtnText: {
    color: "#059669",
    fontWeight: "600",
    fontSize: 14,
  },
});
