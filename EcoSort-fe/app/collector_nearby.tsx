import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";

import CollectionHeader from "@/components/collection/CollectionHeader";
import FadeIn from "@/components/collection/FadeIn";
import { COLLECTION } from "@/styles/collection.theme";
import {
  createCollectionOffer,
  getNearbyCollectionPosts,
} from "@/services/collection_post.service";
import { useProfileContext } from "@/contexts/profile-context";
import { openCollectorRegister } from "@/utils/collector-register-gate";
import { wasteTypeLabelVi } from "@/utils/collection-status";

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
  has_pending_offer?: boolean;
  viewer_offer_status?: string | null;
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

// Animated card wrapper
function AnimatedCard({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 60, 600),
      useNativeDriver: true,
    }).start();
  }, [anim, index]);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export default function CollectorNearbyScreen() {
  const router = useRouter();
  const { profile, remoteLoaded } = useProfileContext();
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
        "Người dân sẽ xem và phản hồi yêu cầu của bạn.",
        [
          {
            text: "OK",
            onPress: () =>
              router.replace({
                pathname: "/my_pickup_posts",
                params: { tab: "PENDING" },
              }),
          },
        ],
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
      pathname: "/collection_post_detail",
      params: { id: String(post.id) },
    });
  };

  if (!isApprovedCollector) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.blockedWrap}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="shield-outline" size={36} color={COLLECTION.green} />
          </View>
          <Text style={styles.blockedTitle}>Cần tài khoản thu gom</Text>
          <Text style={styles.blockedSub}>
            Chỉ người thu gom đã được admin duyệt mới xem yêu cầu gần bạn.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => openCollectorRegister(router, profile, remoteLoaded)}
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

  const renderItem = ({
    item,
    index,
  }: {
    item: NearbyPost;
    index: number;
  }) => {
    const img = postImage(item);
    const busy = offeringId === item.id;

    return (
      <AnimatedCard index={index}>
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
                <Ionicons name="navigate" size={11} color={COLLECTION.green} />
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
              <Ionicons name="leaf-outline" size={12} color={COLLECTION.accent} />
              <Text style={styles.metaText} numberOfLines={1}>
                {wasteTypeLabelVi(item.waste_type)}
                {item.quantity_value != null
                  ? ` · ${item.quantity_value} ${item.quantity_unit || ""}`
                  : ""}
              </Text>
            </View>

            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={12} color="#6B7280" />
              <Text style={styles.metaText} numberOfLines={1}>
                {item.address || "Chưa có địa chỉ"}
              </Text>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.ownerChip}>
                <Ionicons name="person-outline" size={11} color="#6B7280" />
                <Text style={styles.ownerText} numberOfLines={1}>
                  {item.full_name || "Người dân"}
                </Text>
              </View>
              {item.viewer_offer_status === "pending" || item.has_pending_offer ? (
                <View style={styles.takenChip}>
                  <Text style={styles.takenChipText}>
                    {item.viewer_offer_status === "pending"
                      ? "Bạn đang gửi yêu cầu nhận đơn này"
                      : "Có người đang nhận đơn này"}
                  </Text>
                </View>
              ) : (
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
              )}
            </View>
          </View>
        </Pressable>
      </AnimatedCard>
    );
  };

  const showList =
    loadState === "ready" || (loadState === "error" && posts.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Yêu cầu gần bạn"
        subtitle={
          coordsLabel
            ? `GPS: ${coordsLabel}`
            : "Yêu cầu thu gom theo vị trí"
        }
        style={{ marginHorizontal: 0, borderRadius: 0 }}
        right={
          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerIconBtn}
              onPress={() => router.push("/collector_map")}
              accessibilityRole="button"
              accessibilityLabel="Mở bản đồ"
            >
              <Ionicons name="map-outline" size={20} color={COLLECTION.green} />
            </Pressable>
            <Pressable
              style={styles.headerIconBtn}
              onPress={() => fetchNearby()}
              disabled={loadState === "locating" || loadState === "loading"}
              accessibilityRole="button"
              accessibilityLabel="Làm mới vị trí"
            >
              <Ionicons name="locate-outline" size={20} color={COLLECTION.green} />
            </Pressable>
          </View>
        }
      />

      {loadState === "ready" && (
        <FadeIn>
        <View style={styles.summaryBar}>
          <View style={styles.summaryLeft}>
            <Ionicons name="radio-outline" size={16} color={COLLECTION.green} />
            <Text style={styles.summaryMain}>
              {posts.length} yêu cầu gần bạn
            </Text>
          </View>
          <View style={styles.summaryChip}>
            <Text style={styles.summaryChipText}>30 km</Text>
          </View>
          <Text style={styles.summarySub}>Chỉ hiện đơn chờ người nhận</Text>
        </View>
        </FadeIn>
      )}

      {/* Denied state */}
      {loadState === "denied" && (
        <View style={styles.stateBox}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="location-outline" size={36} color="#F59E0B" />
          </View>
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

      {/* Loading state */}
      {(loadState === "locating" || loadState === "loading") && !refreshing && (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={COLLECTION.green} />
          <Text style={styles.stateTitle}>
            {loadState === "locating"
              ? "Đang lấy vị trí..."
              : "Đang tìm yêu cầu..."}
          </Text>
          <Text style={styles.stateSub}>
            {loadState === "locating"
              ? "Đang lấy vị trí GPS của bạn"
              : "Tìm kiếm yêu cầu thu gom gần bạn nhất"}
          </Text>
        </View>
      )}

      {/* Error state */}
      {loadState === "error" && !showList && (
        <View style={styles.stateBox}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="cloud-offline-outline" size={36} color="#94A3B8" />
          </View>
          <Text style={styles.stateTitle}>Không tải được dữ liệu</Text>
          <Text style={styles.stateSub}>{errorMsg}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => fetchNearby()}>
            <Text style={styles.primaryBtnText}>Thử lại</Text>
          </Pressable>
        </View>
      )}

      {/* List */}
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
              tintColor={COLLECTION.green}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <View style={styles.emptyInline}>
              <View style={styles.stateIconWrap}>
                <Ionicons name="search-outline" size={32} color="#94A3B8" />
              </View>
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
    backgroundColor: COLLECTION.bg,
  },
  headerActions: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryBar: {
    backgroundColor: COLLECTION.surface,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  summaryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  summaryMain: {
    fontSize: 13,
    fontWeight: "700",
    color: COLLECTION.greenDark,
  },
  summaryChip: {
    backgroundColor: COLLECTION.greenPale,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  summaryChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLLECTION.green,
  },
  summarySub: {
    fontSize: 11,
    color: COLLECTION.muted,
    width: "100%",
  },
  // List
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 24,
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  // Card
  card: {
    flexDirection: "row",
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    minHeight: 112,
    ...COLLECTION.shadow,
  },
  cardPressed: {
    opacity: 0.93,
    transform: [{ scale: 0.99 }],
  },
  cardImage: {
    width: 96,
    minHeight: 112,
    backgroundColor: "#F1F5F9",
  },
  cardImagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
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
    color: COLLECTION.text,
  },
  distBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: COLLECTION.greenPale,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  distText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLLECTION.green,
  },
  caption: {
    fontSize: 11,
    color: COLLECTION.muted,
    marginTop: 3,
    lineHeight: 15,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    color: COLLECTION.muted,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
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
    color: COLLECTION.muted,
    fontWeight: "600",
  },
  offerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLLECTION.green,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    minWidth: 90,
    justifyContent: "center",
  },
  offerBtnBusy: {
    opacity: 0.8,
  },
  offerBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  takenChip: {
    flexShrink: 1,
    maxWidth: "58%",
    backgroundColor: "#FFF7ED",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  takenChipText: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "right",
  },
  sep: {
    height: 10,
  },
  // State screens
  stateBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 4,
  },
  stateIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLLECTION.bg,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  stateTitle: {
    marginTop: 4,
    fontSize: 17,
    fontWeight: "800",
    color: COLLECTION.text,
    textAlign: "center",
  },
  stateSub: {
    marginTop: 6,
    fontSize: 13,
    color: COLLECTION.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  // Empty inline
  emptyInline: {
    alignItems: "center",
    paddingVertical: 56,
  },
  emptyTitle: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: "800",
    color: COLLECTION.text,
  },
  emptySub: {
    marginTop: 6,
    fontSize: 13,
    color: COLLECTION.muted,
    textAlign: "center",
    lineHeight: 19,
  },
  // Blocked
  blockedWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 4,
  },
  blockedTitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.text,
  },
  blockedSub: {
    marginTop: 8,
    fontSize: 14,
    color: COLLECTION.muted,
    textAlign: "center",
    lineHeight: 21,
  },
  // Buttons
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLLECTION.green,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  ghostBtn: {
    marginTop: 8,
    paddingVertical: 10,
  },
  ghostBtnText: {
    color: COLLECTION.green,
    fontWeight: "600",
    fontSize: 14,
  },
});
