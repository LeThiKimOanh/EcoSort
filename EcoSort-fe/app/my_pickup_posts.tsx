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
          <Ionicons name="chevron-back" size={21} color="#0F172A" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>Đơn thu gom của tôi</Text>
          <Text style={styles.headerSubtitle}>
            Theo dõi trạng thái giao dịch
          </Text>
        </View>
        <View style={styles.backBtnPlaceholder} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#0A704F" size="large" />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          data={sortedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Ionicons name="file-tray-outline" size={30} color="#0A704F" />
              </View>
              <Text style={styles.emptyTitle}>Chưa có giao dịch</Text>
              <Text style={styles.empty}>
                Bạn chưa có giao dịch thu gom nào.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const status = getPostStatus(item);

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIcon}>
                    <Ionicons name="cube-outline" size={20} color="#0A704F" />
                  </View>

                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.cardTitle}>
                      {item.title || "Đơn thu gom"}
                    </Text>
                    <View style={styles.statusBadge}>
                      <Ionicons name="ellipse" size={7} color="#0A704F" />
                      <Text style={styles.statusText}>
                        {COLLECTION_FLOW_STATUS_LABELS[status]}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.infoRow}>
                  <Ionicons name="person-outline" size={16} color="#64748B" />
                  <Text style={styles.infoLabel}>Người thu gom</Text>
                  <Text style={styles.infoValue}>
                    {item.collector_full_name || "-"}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={16} color="#64748B" />
                  <Text style={styles.infoLabel}>Số điện thoại</Text>
                  <Text style={styles.infoValue}>
                    {item.collector_phone || "-"}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="trash-outline" size={16} color="#64748B" />
                  <Text style={styles.infoLabel}>Loại rác</Text>
                  <Text style={styles.infoValue}>
                    {item.waste_type || "-"} - {item.quantity_value ?? "-"}{" "}
                    {item.quantity_unit || ""}
                  </Text>
                </View>

                <View style={styles.addressRow}>
                  <Ionicons name="location-outline" size={16} color="#64748B" />
                  <View style={styles.addressContent}>
                    <Text style={styles.infoLabel}>Địa chỉ</Text>
                    <Text style={styles.addressText}>
                      {item.address || "-"}
                    </Text>
                  </View>
                </View>

                {item.collector_completed_at ? (
                  <View style={styles.pendingBox}>
                    <Ionicons name="time-outline" size={16} color="#B45309" />
                    <Text style={styles.pending}>
                      Người thu gom đã báo hoàn tất lúc{" "}
                      {new Date(item.collector_completed_at).toLocaleString(
                        "vi-VN",
                      )}
                    </Text>
                  </View>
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
                    {confirmingId === item.id ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color="#fff"
                      />
                    )}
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
  safe: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: "#F8FAFC",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  backBtnPlaceholder: {
    width: 40,
    height: 40,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "500",
  },
  list: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 34,
    gap: 14,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 90,
    paddingHorizontal: 30,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 6,
  },
  empty: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 6,
  },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    color: "#0A704F",
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: "#EEF2F7",
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  infoLabel: {
    width: 96,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "700",
    textAlign: "right",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 2,
  },
  addressContent: {
    flex: 1,
  },
  addressText: {
    marginTop: 4,
    fontSize: 13,
    color: "#0F172A",
    lineHeight: 19,
    fontWeight: "600",
  },
  pendingBox: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 14,
    padding: 11,
  },
  pending: {
    flex: 1,
    fontSize: 12,
    color: "#B45309",
    fontWeight: "700",
    lineHeight: 18,
  },
  confirmBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  confirmText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
  btnDisabled: {
    opacity: 0.75,
  },
});
