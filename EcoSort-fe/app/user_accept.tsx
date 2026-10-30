import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useLocalSearchParams, useRouter } from "expo-router";

import RowActionMenu from "@/components/ui/RowActionMenu";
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

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    bg: string;
  }
> = {
  WAITING_COLLECTOR: {
    label: "Chờ người nhận",
    color: "#B45309",
    bg: "#FEF3C7",
  },

  COLLECTING: {
    label: "Đang thu gom",
    color: "#2563EB",
    bg: "#DBEAFE",
  },

  COMPLETED: {
    label: "Hoàn tất",
    color: "#15803D",
    bg: "#DCFCE7",
  },

  CANCELLED: {
    label: "Đã hủy",
    color: "#DC2626",
    bg: "#FEE2E2",
  },
};

const collectorFlowKey = (item: AssignedPost) =>
  normalizeCollectionFlowStatus(item.collection_status || item.status);

export default function CollectorAssignedScreen() {
  const router = useRouter();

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
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#16A34A" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#111827" />
        </Pressable>

        <Text style={styles.title}>Đơn thu gom</Text>

        <View style={{ width: 36 }} />
      </View>

      <View style={styles.summaryWrap}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{summary.collecting}</Text>

          <Text style={styles.summaryLabel}>Đang xử lý</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{summary.totalCompleted}</Text>

          <Text style={styles.summaryLabel}>Hoàn tất</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{summary.ratingCount}</Text>

          <Text style={styles.summaryLabel}>Đánh giá</Text>
        </View>
      </View>

      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabBtn, tab === "assigned" && styles.tabBtnActive]}
          onPress={() => setTab("assigned")}
        >
          <Text
            style={[styles.tabText, tab === "assigned" && styles.tabTextActive]}
          >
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

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
        }}
        ListEmptyComponent={<Text style={styles.empty}>Không có dữ liệu</Text>}
        renderItem={({ item }) => {
          const image = item.images?.[0] || item.image_url;

          const flowKey = collectorFlowKey(item);
          const status = STATUS_CONFIG[flowKey];

          const highlighted = focusPostId === item.id;

          return (
            <Pressable
              style={[styles.card, highlighted && styles.cardHighlight]}
              // onPress={() =>
              //   router.push(
              //     `/collection-post/${item.id}`,
              //   )
              // }
            >
              {image ? (
                <Image source={{ uri: image }} style={styles.image} />
              ) : null}

              <View style={styles.content}>
                <View style={styles.topRow}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.title}
                  </Text>

                  <View style={styles.topRowRight}>
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: status?.bg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color: status?.color,
                          },
                        ]}
                      >
                        {status?.label}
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

                <Text style={styles.caption} numberOfLines={2}>
                  {item.caption || "Không có mô tả"}
                </Text>

                <Text style={styles.info}>
                  Người dân: {item.owner_full_name}
                </Text>

                <Text style={styles.info}>
                  SĐT: {item.contact_phone || item.owner_phone || "-"}
                </Text>

                <Text style={styles.info}>Loại rác: {item.waste_type}</Text>

                <Text style={styles.info}>
                  Khối lượng: {item.quantity_value} {item.quantity_unit}
                </Text>

                <Text style={styles.info}>Địa chỉ: {item.address}</Text>

                {item.updated_at ? (
                  <Text style={styles.time}>
                    Cập nhật:{" "}
                    {new Date(item.updated_at).toLocaleString("vi-VN")}
                  </Text>
                ) : null}

                {flowKey === "COLLECTING" ? (
                  <Pressable
                    style={[
                      styles.completeBtn,
                      completingId === item.id && styles.disabled,
                    ]}
                    disabled={completingId === item.id}
                    onPress={() => onCollectorComplete(item.id)}
                  >
                    <Text style={styles.completeText}>
                      {completingId === item.id
                        ? "Đang xử lý..."
                        : "Đánh dấu hoàn tất"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F4F7FB",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
  },

  summaryWrap: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 14,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },

  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#16A34A",
  },

  summaryLabel: {
    marginTop: 4,
    color: "#64748B",
    fontSize: 12,
  },

  tabRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    padding: 4,
  },

  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
  },

  tabBtnActive: {
    backgroundColor: "#fff",
  },

  tabText: {
    color: "#64748B",
    fontWeight: "600",
  },

  tabTextActive: {
    color: "#111827",
    fontWeight: "700",
  },

  empty: {
    marginTop: 60,
    textAlign: "center",
    color: "#64748B",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 18,
  },

  cardHighlight: {
    borderWidth: 2,
    borderColor: "#22C55E",
  },

  image: {
    width: "100%",
    height: 210,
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
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  caption: {
    marginTop: 8,
    color: "#6B7280",
    lineHeight: 20,
  },

  info: {
    marginTop: 8,
    color: "#374151",
    fontSize: 13,
  },

  time: {
    marginTop: 10,
    color: "#94A3B8",
    fontSize: 11,
  },

  completeBtn: {
    marginTop: 14,
    backgroundColor: "#16A34A",
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  completeText: {
    color: "#fff",
    fontWeight: "700",
  },

  disabled: {
    opacity: 0.6,
  },
});
