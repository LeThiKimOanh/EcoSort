import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  collectorCompletePost,
  getCollectorHistory,
  getCollectorSummary,
} from "@/services/collection_post.service";

type AssignedPost = {
  id: string;
  title: string;
  waste_type?: string;
  quantity_value?: number;
  quantity_unit?: string;
  address?: string;
  contact_phone?: string;
  owner_full_name?: string;
  owner_phone?: string;
  status: string;
  collector_completed_at?: string | null;
  resident_confirmed_at?: string | null;
  updated_at?: string;
};

type CollectorSummary = {
  totalAssigned: number;
  totalCompleted: number;
  waitingUserConfirm: number;
  ratingCount: number;
};

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Đơn đang mở",
  PENDING_USER_CONFIRM: "Đang chờ người dân xác nhận",
  ASSIGNED: "Đơn đã được chấp nhận",
  COMPLETED: "Giao dịch đã hoàn tất",
  CANCELLED: "Đơn đã hủy",
};

export default function CollectorAssignedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const focusPostId = Array.isArray(params.postId) ? params.postId[0] : params.postId;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AssignedPost[]>([]);
  const [summary, setSummary] = useState<CollectorSummary>({
    totalAssigned: 0,
    totalCompleted: 0,
    waitingUserConfirm: 0,
    ratingCount: 0,
  });
  const [tab, setTab] = useState<"assigned" | "history">("assigned");
  const [completingId, setCompletingId] = useState("");

  const load = async () => {
    try {
      const historyRes = await getCollectorHistory();
      setItems(Array.isArray(historyRes?.data) ? historyRes.data : []);
    } catch (err: any) {
      setItems([]);
      Alert.alert("Lỗi", err?.response?.data?.message || "Không tải được danh sách đơn thu gom");
    }
    try {
      const summaryRes = await getCollectorSummary();
      setSummary(summaryRes?.data || {
        totalAssigned: 0,
        totalCompleted: 0,
        waitingUserConfirm: 0,
        ratingCount: 0,
      });
    } catch (err: any) {
      // Không làm crash màn nếu summary lỗi
      setSummary({
        totalAssigned: 0,
        totalCompleted: 0,
        waitingUserConfirm: 0,
        ratingCount: 0,
      });
      console.log("Collector summary error:", err?.response?.data || err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sortedItems = useMemo(() => {
    const filtered =
      tab === "assigned"
        ? items.filter(
            (item) =>
              item.status === "ASSIGNED" && !item.collector_completed_at
          )
        : items.filter((item) => !!item.collector_completed_at);
    if (!focusPostId) return filtered;
    return [...filtered].sort((a, b) => {
      if (a.id === focusPostId) return -1;
      if (b.id === focusPostId) return 1;
      return 0;
    });
  }, [focusPostId, items, tab]);

  const onCollectorComplete = async (postId: string) => {
    try {
      setCompletingId(postId);
      await collectorCompletePost(postId);
      Alert.alert("Thành công", "Đã báo người dân xác nhận hoàn tất.");
      await load();
    } catch (err: any) {
      Alert.alert("Lỗi", err?.response?.data?.message || "Không thể cập nhật trạng thái");
    } finally {
      setCompletingId("");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.title}>Đơn đã được chấp nhận</Text>
        <View style={styles.backBtn} />
      </View>
      <View style={styles.summaryWrap}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.totalAssigned}</Text>
          <Text style={styles.summaryLabel}>Đã nhận</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.totalCompleted}</Text>
          <Text style={styles.summaryLabel}>Hoàn tất</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.ratingCount}</Text>
          <Text style={styles.summaryLabel}>Đánh giá</Text>
        </View>
      </View>
      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabBtn, tab === "assigned" && styles.tabBtnActive]}
          onPress={() => setTab("assigned")}
        >
          <Text style={[styles.tabText, tab === "assigned" && styles.tabTextActive]}>
            Đơn đang xử lý
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === "history" && styles.tabBtnActive]}
          onPress={() => setTab("history")}
        >
          <Text style={[styles.tabText, tab === "history" && styles.tabTextActive]}>
            Lịch sử giao dịch
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#0A704F" />
        </View>
      ) : (
        <FlatList
          data={sortedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {tab === "assigned"
                ? "Bạn chưa có đơn nào đang xử lý."
                : "Chưa có đơn nào đã đánh dấu thu gom."}
            </Text>
          }
          renderItem={({ item }) => {
            const highlighted = focusPostId && item.id === focusPostId;
            return (
              <View style={[styles.card, highlighted && styles.cardHighlight]}>
                <Text style={styles.cardTitle}>{item.title || "Đơn thu gom"}</Text>
                <Text style={styles.row}>
                  Trạng thái: {STATUS_LABEL[item.status] || item.status}
                </Text>
                <Text style={styles.row}>Người dân: {item.owner_full_name || "-"}</Text>
                <Text style={styles.row}>
                  SĐT người dân: {item.contact_phone || item.owner_phone || "-"}
                </Text>
                <Text style={styles.row}>Loại rác: {item.waste_type || "-"}</Text>
                <Text style={styles.row}>
                  Khối lượng: {item.quantity_value ?? "-"} {item.quantity_unit || ""}
                </Text>
                <Text style={styles.row}>Địa chỉ: {item.address || "-"}</Text>
                {item.collector_completed_at ? (
                  <Text style={styles.pendingText}>
                    Đã báo hoàn tất:{" "}
                    {new Date(item.collector_completed_at).toLocaleString("vi-VN")}
                  </Text>
                ) : null}
                {item.updated_at ? (
                  <Text style={styles.time}>
                    Cập nhật: {new Date(item.updated_at).toLocaleString("vi-VN")}
                  </Text>
                ) : null}
                {item.status === "ASSIGNED" && !item.collector_completed_at ? (
                  <Pressable
                    style={[
                      styles.completeBtn,
                      completingId === item.id && styles.completeBtnDisabled,
                    ]}
                    onPress={() => onCollectorComplete(item.id)}
                    disabled={completingId === item.id}
                  >
                    <Text style={styles.completeBtnText}>
                      {completingId === item.id
                        ? "Đang xử lý..."
                        : "Đánh dấu đã thu gom"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFF",
  },
  title: { fontSize: 17, fontWeight: "700", color: "#111827" },
  summaryWrap: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  summaryValue: { fontSize: 18, fontWeight: "700", color: "#0A704F" },
  summaryLabel: { fontSize: 11, color: "#64748B", marginTop: 2 },
  tabRow: {
    marginHorizontal: 16,
    flexDirection: "row",
    backgroundColor: "#E5E7EB",
    borderRadius: 10,
    padding: 3,
    marginBottom: 6,
  },
  tabBtn: { flex: 1, borderRadius: 8, alignItems: "center", paddingVertical: 8 },
  tabBtnActive: { backgroundColor: "#fff" },
  tabText: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  tabTextActive: { color: "#111827", fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 12, paddingBottom: 30 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 44, fontSize: 14 },
  card: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 14,
  },
  cardHighlight: {
    borderColor: "#22C55E",
    borderWidth: 1.5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  row: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 20,
    marginBottom: 4,
  },
  time: {
    marginTop: 4,
    fontSize: 11,
    color: "#94A3B8",
  },
  pendingText: {
    marginTop: 2,
    color: "#B45309",
    fontSize: 12,
    fontWeight: "600",
  },
  completeBtn: {
    marginTop: 10,
    borderRadius: 10,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0A704F",
  },
  completeBtnDisabled: { opacity: 0.7 },
  completeBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
