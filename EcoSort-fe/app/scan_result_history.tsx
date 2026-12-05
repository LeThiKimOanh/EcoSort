import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";

import RowActionMenu from "@/components/ui/RowActionMenu";
import {
  deleteScanHistoryItem,
  getScanHistory,
  type ScanHistoryItem,
} from "@/services/scan.service";

const ACTION_META: Record<
  string,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  BINNED: {
    label: "Đã vứt thùng",
    color: "#047857",
    bg: "#D1FAE5",
    icon: "trash-outline",
  },
  POSTED: {
    label: "Đã đăng bài",
    color: "#1D4ED8",
    bg: "#DBEAFE",
    icon: "newspaper-outline",
  },
};

function formatWhen(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function confidenceTone(pct: number) {
  if (pct >= 85) return { bg: "#DCFCE7", color: "#15803D" };
  if (pct >= 60) return { bg: "#FEF3C7", color: "#B45309" };
  return { bg: "#FEE2E2", color: "#B91C1C" };
}

export default function ScanResultHistoryScreen() {
  const router = useRouter();
  const [items, setItems] = useState<ScanHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await getScanHistory({ limit: 80 });
      setItems(Array.isArray(res.data) ? res.data : []);
      setTotal(res.total ?? res.data?.length ?? 0);
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không tải được lịch sử quét";
      setError(msg);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(true);
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  const avgConfidence = useMemo(() => {
    if (!items.length) return 0;
    const sum = items.reduce((a, b) => a + (b.matchPercentage || 0), 0);
    return Math.round(sum / items.length);
  }, [items]);

  const openDetail = (item: ScanHistoryItem) => {
    router.push({
      pathname: "/scan_result",
      params: {
        scanId: String(item.id),
        imageUri: item.imageUrl || "",
        fromHistory: "1",
        priorActionType: item.actionType ?? "",
        itemData: JSON.stringify({
          name: item.itemName,
          category: item.category,
          categoryDisplayName: item.categoryDisplayName,
          categoryId: item.categoryId,
          scrapMaterialId: item.scrapMaterialId,
          wasteItemId: item.wasteItemId,
          type: item.type,
          action: item.action,
          matchPercentage: item.matchPercentage,
          co2Saved: item.co2Saved,
          waterSaved: item.waterSaved,
          decomposeTime: item.decomposeTime,
        }),
      },
    });
  };

  const renderItem = ({ item }: { item: ScanHistoryItem }) => {
    const pct = item.matchPercentage || 0;
    const tone = confidenceTone(pct);
    const actionKey = item.actionType || "";
    const actionMeta = ACTION_META[actionKey];

    return (
      <View style={styles.row}>
        <Pressable
          style={({ pressed }) => [
            styles.rowMain,
            pressed && styles.rowPressed,
          ]}
          onPress={() => openDetail(item)}
        >
          <Image
            source={{
              uri: item.imageUrl || "https://via.placeholder.com/120",
            }}
            style={styles.thumb}
          />
          <View style={styles.rowBody}>
            <View style={styles.rowTop}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.itemName}
              </Text>
              <View style={[styles.pctBadge, { backgroundColor: tone.bg }]}>
                <Text style={[styles.pctText, { color: tone.color }]}>
                  {pct}%
                </Text>
              </View>
            </View>
            <Text style={styles.category} numberOfLines={1}>
              {item.category} · {item.type}
            </Text>
            <View style={styles.rowBottom}>
              <View style={styles.timeRow}>
                <Ionicons name="time-outline" size={12} color="#94A3B8" />
                <Text style={styles.timeText}>{formatWhen(item.createdAt)}</Text>
              </View>
              {actionMeta ? (
                <View
                  style={[styles.actionChip, { backgroundColor: actionMeta.bg }]}
                >
                  <Ionicons
                    name={actionMeta.icon}
                    size={11}
                    color={actionMeta.color}
                  />
                  <Text style={[styles.actionText, { color: actionMeta.color }]}>
                    {actionMeta.label}
                  </Text>
                </View>
              ) : (
                <View style={styles.pendingChip}>
                  <Text style={styles.pendingText}>Chưa xử lý</Text>
                </View>
              )}
            </View>
          </View>
        </Pressable>
        <RowActionMenu
          deleteLabel="Xóa lịch sử"
          message="Mục phân loại này sẽ bị xóa vĩnh viễn khỏi lịch sử của bạn."
          onDelete={async () => {
            try {
              await deleteScanHistoryItem(item.id);
              await load(true);
            } catch (e: unknown) {
              const msg =
                (e as { response?: { data?: { message?: string } } })?.response
                  ?.data?.message || "Không thể xóa mục này";
              Alert.alert("Lỗi", msg);
            }
          }}
        />
      </View>
    );
  };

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
          <Text style={styles.headerTitle}>Lịch sử quét</Text>
          <Text style={styles.headerSub}>Phân loại AI của bạn</Text>
        </View>
        <View style={styles.headerStat}>
          <Text style={styles.headerStatVal}>{total}</Text>
          <Text style={styles.headerStatLbl}>lần</Text>
        </View>
      </LinearGradient>

      {!loading && !error && items.length > 0 && (
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <Ionicons name="scan-outline" size={14} color="#059669" />
            <Text style={styles.summaryText}>{items.length} hiển thị</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Ionicons name="analytics-outline" size={14} color="#2563EB" />
            <Text style={styles.summaryText}>TB {avgConfidence}% chính xác</Text>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.centerHint}>Đang tải lịch sử...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color="#94A3B8" />
          <Text style={styles.errorTitle}>Không tải được dữ liệu</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            items.length === 0 ? styles.listEmptyWrap : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#10B981"
            />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="leaf-outline" size={32} color="#10B981" />
              </View>
              <Text style={styles.emptyTitle}>Chưa có lần quét nào</Text>
              <Text style={styles.emptySub}>
                Dùng tab Scan để phân loại rác — kết quả sẽ hiện tại đây.
              </Text>
              <Pressable
                style={styles.scanCta}
                onPress={() => router.push("/camera")}
              >
                <Ionicons name="camera-outline" size={18} color="#fff" />
                <Text style={styles.scanCtaText}>Quét ngay</Text>
              </Pressable>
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
    backgroundColor: "#F1F5F9",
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
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  headerSub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    marginTop: 1,
  },
  headerStat: {
    alignItems: "center",
    minWidth: 44,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  headerStatVal: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 20,
  },
  headerStatLbl: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 10,
    fontWeight: "600",
  },
  summaryBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  summaryItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryDivider: {
    width: 1,
    height: 16,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 8,
  },
  summaryText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 24,
  },
  listEmptyWrap: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: "#E8EEF4",
  },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  rowPressed: {
    opacity: 0.92,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  pctBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pctText: {
    fontSize: 11,
    fontWeight: "800",
  },
  category: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  rowBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 5,
    gap: 6,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 1,
  },
  timeText: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "500",
  },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  actionText: {
    fontSize: 10,
    fontWeight: "700",
  },
  pendingChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pendingText: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
  },
  separator: {
    height: 6,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  centerHint: {
    marginTop: 10,
    fontSize: 13,
    color: "#64748B",
  },
  errorTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  errorSub: {
    marginTop: 6,
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: "#10B981",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  emptyBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  emptySub: {
    marginTop: 8,
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },
  scanCta: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  scanCtaText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
});
