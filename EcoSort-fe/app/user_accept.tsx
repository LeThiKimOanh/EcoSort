import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import CollectionHeader from "@/components/collection/CollectionHeader";
import FadeIn from "@/components/collection/FadeIn";
import RowActionMenu from "@/components/ui/RowActionMenu";
import { COLLECTION, COLLECTION_STATUS } from "@/styles/collection.theme";
import {
  collectorCompletePost,
  getCollectorHistory,
  getCollectorAssignedPosts,
  getCollectorSummary,
  hideCollectorHistoryItem,
} from "@/services/collection_post.service";
import { normalizeCollectionFlowStatus } from "@/utils/collection-status";

type AssignedPost = {
  id: string;

  title: string;

  caption?: string;

  waste_type?: string;

  quantity_value?: number;

  quantity_unit?: string;

  address?: string;

  contact_phone?: string;

  owner_full_name?: string;

  owner_phone?: string;

  approval_status: string;

  collection_status: string;

  status?: string;

  image_url?: string;

  images?: string[];

  collector_completed_at?: string | null;

  resident_confirmed_at?: string | null;

  updated_at?: string;
};

type CollectorSummary = {
  /** Số đơn đang thu gom (COLLECTING) */
  collecting: number;

  totalCompleted: number;

  /** Mọi đơn đã từng gán cho collector (mọi trạng thái) */
  totalAssigned: number;

  ratingCount: number;
};

const collectorFlowKey = (item: AssignedPost) =>
  normalizeCollectionFlowStatus(item.collection_status || item.status);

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
      duration: 340,
      delay: Math.min(index * 70, 500),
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

export default function CollectorAssignedScreen() {
  const params = useLocalSearchParams<{
    postId?: string | string[];
  }>();

  const focusPostId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;

  const [loading, setLoading] = useState(true);

  const [items, setItems] = useState<AssignedPost[]>([]);

  const [summary, setSummary] = useState<CollectorSummary>({
    collecting: 0,
    totalCompleted: 0,
    totalAssigned: 0,
    ratingCount: 0,
  });

  const [tab, setTab] = useState<"assigned" | "history">("assigned");

  const [completingId, setCompletingId] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const assignedRes = await getCollectorAssignedPosts();

      const historyRes = await getCollectorHistory();

      const summaryRes = await getCollectorSummary();

      const assigned = Array.isArray(assignedRes?.data) ? assignedRes.data : [];

      const history = Array.isArray(historyRes?.data) ? historyRes.data : [];

      const merged = new Map<string, AssignedPost>();
      for (const p of [...assigned, ...history]) {
        if (p?.id) merged.set(p.id, p as AssignedPost);
      }
      setItems(Array.from(merged.values()));

      const s = summaryRes?.data;
      if (s && typeof s === "object") {
        setSummary({
          collecting: Number(s.collecting ?? 0),
          totalCompleted: Number(s.totalCompleted ?? 0),
          totalAssigned: Number(s.totalAssigned ?? 0),
          ratingCount: Number(s.ratingCount ?? 0),
        });
      }
    } catch (err: any) {
      console.log(err);
      Alert.alert(
        "Không tải được đơn thu gom",
        err?.response?.data?.message ||
          err?.message ||
          "Kiểm tra kết nối hoặc đăng nhập lại.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const filteredItems = useMemo(() => {
    const filtered =
      tab === "assigned"
        ? items.filter((item) => collectorFlowKey(item) === "COLLECTING")
        : items.filter((item) => {
            const k = collectorFlowKey(item);
            return k === "COMPLETED" || k === "CANCELLED";
          });

    if (!focusPostId) return filtered;

    return [...filtered].sort((a, b) => {
      if (a.id === focusPostId) return -1;

      if (b.id === focusPostId) return 1;

      return 0;
    });
  }, [items, tab, focusPostId]);

  const onCollectorComplete = async (postId: string) => {
    try {
      setCompletingId(postId);

      await collectorCompletePost(postId);

      Alert.alert("Thành công", "Đã cập nhật trạng thái hoàn tất.");

      await load();
    } catch (err: any) {
      Alert.alert("Lỗi", err?.response?.data?.message || "Không thể cập nhật");
    } finally {
      setCompletingId("");
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={["top"]}>
        <ActivityIndicator size="large" color={COLLECTION.green} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Đơn thu gom"
        subtitle="Nhận đơn, cập nhật tiến độ và hoàn tất thu gom"
        style={{ marginHorizontal: 0, borderRadius: 0 }}
      />

      <FadeIn delay={40}>
        <View style={styles.statsRow}>
          <StatCard label="Đang xử lý" value={summary.collecting} icon="bicycle-outline" color={COLLECTION.green} />
          <StatCard label="Hoàn tất" value={summary.totalCompleted} icon="checkmark-circle-outline" color={COLLECTION.info} />
          <StatCard label="Đánh giá" value={summary.ratingCount} icon="star-outline" color={COLLECTION.warning} />
        </View>
      </FadeIn>

      <FadeIn delay={80}>
      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabBtn, tab === "assigned" && styles.tabBtnActive]}
          onPress={() => setTab("assigned")}
        >
          <Text style={[styles.tabText, tab === "assigned" && styles.tabTextActive]}>
            Đang xử lý
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabBtn, tab === "history" && styles.tabBtnActive]}
          onPress={() => setTab("history")}
        >
          <Text
            style={[styles.tabText, tab === "history" && styles.tabTextActive]}
          >
            Lịch sử
          </Text>
        </Pressable>
      </View>
      </FadeIn>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 120,
          gap: 12,
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Ionicons name="bicycle-outline" size={28} color={COLLECTION.green} />
            </View>
            <Text style={styles.emptyTitle}>Không có dữ liệu</Text>
            <Text style={styles.emptyText}>Chưa có đơn nào trong mục này.</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const image = item.images?.[0] || item.image_url;

          const flowKey = collectorFlowKey(item);
          const status = COLLECTION_STATUS[flowKey as keyof typeof COLLECTION_STATUS];

          const highlighted = focusPostId === item.id;

          return (
            <AnimatedCard index={index}>
              <Pressable
                style={[styles.card, highlighted && styles.cardHighlight]}
              >
                {image ? (
                  <Image source={{ uri: image }} style={styles.image} />
                ) : null}

                <View style={styles.content}>
                  {/* Title + status + action menu */}
                  <View style={styles.topRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.title}
                    </Text>

                    <View style={styles.topRowRight}>
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: status?.bg },
                        ]}
                      >
                        <View style={[styles.badgeDot, { backgroundColor: status?.dot }]} />
                        <Text
                          style={[
                            styles.badgeText,
                            { color: status?.color },
                          ]}
                        >
                          {status?.label ?? flowKey}
                        </Text>
                      </View>
                      {flowKey === "COMPLETED" ? (
                        <RowActionMenu
                          deleteLabel="Xóa lịch sử"
                          onDelete={async () => {
                            try {
                              await hideCollectorHistoryItem(item.id);
                              await load();
                            } catch (err: unknown) {
                              const msg =
                                (
                                  err as {
                                    response?: { data?: { message?: string } };
                                  }
                                )?.response?.data?.message || "Không thể xóa";
                              Alert.alert("Lỗi", msg);
                            }
                          }}
                        />
                      ) : null}
                    </View>
                  </View>

                  {/* Caption */}
                  {!!item.caption && (
                    <Text style={styles.caption} numberOfLines={2}>
                      {item.caption}
                    </Text>
                  )}

                  <View style={styles.infoGrid}>
                    <InfoPill icon="person-outline" text={item.owner_full_name || "—"} />
                    <InfoPill icon="call-outline" text={item.contact_phone || item.owner_phone || "—"} />
                    <InfoPill
                      icon="leaf-outline"
                      text={
                        item.waste_type
                          ? `${item.waste_type}${item.quantity_value != null ? ` · ${item.quantity_value} ${item.quantity_unit || ""}` : ""}`
                          : "—"
                      }
                    />
                    <InfoPill icon="location-outline" text={item.address || "—"} />
                  </View>

                  {item.updated_at ? (
                    <Text style={styles.time}>
                      Cập nhật:{" "}
                      {new Date(item.updated_at).toLocaleString("vi-VN")}
                    </Text>
                  ) : null}

                  {flowKey === "COLLECTING" ? (
                    <Pressable
                      style={({ pressed }) => [
                        styles.completeBtn,
                        completingId === item.id && styles.disabled,
                        pressed && styles.completeBtnPressed,
                      ]}
                      disabled={completingId === item.id}
                      onPress={() => onCollectorComplete(item.id)}
                    >
                      {completingId === item.id ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                      )}
                      <Text style={styles.completeText}>
                        {completingId === item.id ? "Đang xử lý..." : "Đánh dấu hoàn tất"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            </AnimatedCard>
          );
        }}
      />
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoPill({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.infoPill}>
      <Ionicons name={icon} size={12} color={COLLECTION.muted} />
      <Text style={styles.infoPillText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  // Stats
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  statIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  statLabel: {
    marginTop: 2,
    color: COLLECTION.muted,
    fontSize: 11,
    fontWeight: "500",
  },

  // Tabs
  tabRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: COLLECTION.borderLight,
    borderRadius: 14,
    padding: 3,
  },

  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
  },

  tabBtnActive: {
    backgroundColor: COLLECTION.surface,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.07, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 1 },
    }),
  },

  tabText: {
    color: COLLECTION.muted,
    fontWeight: "600",
    fontSize: 13,
  },

  tabTextActive: {
    color: COLLECTION.text,
    fontWeight: "700",
  },

  // Empty state
  emptyWrap: {
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLLECTION.text,
    marginBottom: 5,
  },
  emptyText: {
    textAlign: "center",
    color: COLLECTION.muted,
    fontSize: 13,
    lineHeight: 19,
  },

  // Cards
  card: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },

  cardHighlight: {
    borderWidth: 2,
    borderColor: COLLECTION.accent,
  },

  image: {
    width: "100%",
    height: 190,
  },

  content: {
    padding: 14,
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },

  topRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },

  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLLECTION.text,
  },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },

  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  caption: {
    marginTop: 7,
    color: COLLECTION.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  infoGrid: {
    marginTop: 10,
    gap: 6,
  },

  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  infoPillText: {
    flex: 1,
    fontSize: 12,
    color: COLLECTION.text,
    fontWeight: "500",
  },

  time: {
    marginTop: 8,
    color: COLLECTION.soft,
    fontSize: 11,
  },

  completeBtn: {
    marginTop: 14,
    backgroundColor: COLLECTION.green,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  completeBtnPressed: { opacity: 0.88 },

  completeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },

  disabled: {
    opacity: 0.6,
  },
});
