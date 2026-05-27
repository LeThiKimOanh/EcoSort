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

import RowActionMenu from "@/components/ui/RowActionMenu";
import {
  getOwnerTransactions,
  hideOwnerTransaction,
  ownerConfirmCompleted,
} from "@/services/collection_post.service";
import {
  COLLECTION_FLOW_STATUS_LABELS,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

type OwnerTransaction = {
  id: string;
  title: string;
  status?: string;
  collection_status?: string;
  waste_type?: string;
  quantity_value?: number;
  quantity_unit?: string;
  address?: string;
  collector_full_name?: string;
  collector_phone?: string;
  collector_completed_at?: string | null;
  resident_confirmed_at?: string | null;
  updated_at?: string;
};

export default function MyPickupPostsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const focusPostId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<OwnerTransaction[]>([]);
  const [confirmingId, setConfirmingId] = useState<string>("");

  const load = async () => {
    try {
      const res = await getOwnerTransactions();
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sortedItems = useMemo(() => {
    if (!focusPostId) return items;
    return [...items].sort((a, b) =>
      a.id === focusPostId ? -1 : b.id === focusPostId ? 1 : 0,
    );
  }, [focusPostId, items]);

  const getPostStatus = (item: OwnerTransaction) =>
    normalizeCollectionFlowStatus(item.collection_status || item.status);

  const canConfirm = (item: OwnerTransaction) =>
    getPostStatus(item) === "COMPLETED" &&
    !!item.collector_completed_at &&
    !item.resident_confirmed_at;

  const onConfirm = async (postId: string) => {
    try {
      setConfirmingId(postId);
      await ownerConfirmCompleted(postId);
      Alert.alert("Thành công", "Bạn đã xác nhận hoàn tất giao dịch thu gom.");
      await load();
    } catch (err: any) {
      Alert.alert(
        "Lỗi",
        err?.response?.data?.message || "Không thể xác nhận hoàn tất",
      );
    } finally {
      setConfirmingId("");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.title}>Đơn thu gom của tôi</Text>
        <View style={styles.backBtn} />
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
            <Text style={styles.empty}>Bạn chưa có giao dịch thu gom nào.</Text>
          }
          renderItem={({ item }) => {
            const postStatus = getPostStatus(item);
            const isCompleted = postStatus === "COMPLETED";

            return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title || "Đơn thu gom"}
                </Text>
                {isCompleted ? (
                  <RowActionMenu
                    deleteLabel="Xóa lịch sử"
                    onDelete={async () => {
                      try {
                        await hideOwnerTransaction(item.id);
                        await load();
                      } catch (err: unknown) {
                        const msg =
                          (err as { response?: { data?: { message?: string } } })
                            ?.response?.data?.message || "Không thể xóa";
                        Alert.alert("Lỗi", msg);
                      }
                    }}
                  />
                ) : null}
              </View>
              <Text style={styles.row}>
                Trạng thái:{" "}
                {COLLECTION_FLOW_STATUS_LABELS[getPostStatus(item)]}
              </Text>
              <Text style={styles.row}>
                Người thu gom: {item.collector_full_name || "-"}
              </Text>
              <Text style={styles.row}>
                SĐT người thu gom: {item.collector_phone || "-"}
              </Text>
              <Text style={styles.row}>
                Loại rác: {item.waste_type || "-"} -{" "}
                {item.quantity_value ?? "-"} {item.quantity_unit || ""}
              </Text>
              <Text style={styles.row}>Địa chỉ: {item.address || "-"}</Text>
              {item.collector_completed_at ? (
                <Text style={styles.pending}>
                  Người thu gom đã báo hoàn tất lúc{" "}
                  {new Date(item.collector_completed_at).toLocaleString(
                    "vi-VN",
                  )}
                </Text>
              ) : null}
              {canConfirm(item) ? (
                <Pressable
                  style={[
                    styles.confirmBtn,
                    confirmingId === item.id && styles.btnDisabled,
                  ]}
                  onPress={() => onConfirm(item.id)}
                  disabled={confirmingId === item.id}
                >
                  <Text style={styles.confirmText}>
                    {confirmingId === item.id
                      ? "Đang xác nhận..."
                      : "Xác nhận hoàn tất"}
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
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { padding: 16, gap: 12, paddingBottom: 30 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 44, fontSize: 14 },
  card: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  row: { fontSize: 13, color: "#334155", lineHeight: 20, marginBottom: 4 },
  pending: { marginTop: 4, fontSize: 12, color: "#B45309", fontWeight: "600" },
  confirmBtn: {
    marginTop: 10,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  btnDisabled: { opacity: 0.7 },
});
