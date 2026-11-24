import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Pressable,
  ScrollView,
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
  getOwnerTransactions,
  hideOwnerTransaction,
  ownerConfirmCompleted,
} from "@/services/collection_post.service";
import {
  COLLECTION_FLOW_STATUS_LABELS,
  CollectionFlowStatus,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

type FilterKey = "ALL" | CollectionFlowStatus;

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "ALL",              label: "Tất cả" },
  { key: "WAITING_COLLECTOR", label: "Chờ nhận" },
  { key: "COLLECTING",       label: "Đang gom" },
  { key: "COMPLETED",        label: "Hoàn tất" },
  { key: "CANCELLED",        label: "Đã hủy" },
];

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

// ── Animated list item wrapper ──────────────────────────────────────────────
function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 350,
      delay: Math.min(index * 80, 600),
      useNativeDriver: true,
    }).start();
  }, []);
  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export default function MyPickupPostsScreen() {
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const focusPostId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<OwnerTransaction[]>([]);
  const [confirmingId, setConfirmingId] = useState<string>("");
  const [filterKey, setFilterKey] = useState<FilterKey>("ALL");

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

  const getPostStatus = (item: OwnerTransaction) =>
    normalizeCollectionFlowStatus(item.collection_status || item.status);

  const sortedItems = useMemo(() => {
    if (!focusPostId) return items;
    return [...items].sort((a, b) =>
      a.id === focusPostId ? -1 : b.id === focusPostId ? 1 : 0,
    );
  }, [focusPostId, items]);

  const displayedItems = useMemo(() => {
    if (filterKey === "ALL") return sortedItems;
    return sortedItems.filter((item) => getPostStatus(item) === filterKey);
  }, [sortedItems, filterKey]);

  // Count items that are COMPLETED but not yet resident_confirmed
  const pendingConfirmCount = useMemo(
    () =>
      items.filter(
        (it) =>
          getPostStatus(it) === "COMPLETED" &&
          !!it.collector_completed_at &&
          !it.resident_confirmed_at,
      ).length,
    [items],
  );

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
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Đơn thu gom của tôi"
        subtitle="Theo dõi & xác nhận giao dịch"
        style={{ marginHorizontal: 0, borderRadius: 0 }}
        right={
          pendingConfirmCount > 0 ? (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>{pendingConfirmCount}</Text>
            </View>
          ) : undefined
        }
      />

      <FadeIn delay={60}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {FILTER_TABS.map((tab) => {
            const isActive = filterKey === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setFilterKey(tab.key)}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </FadeIn>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          data={displayedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Ionicons name="file-tray-outline" size={28} color={COLLECTION.green} />
              </View>
              <Text style={styles.emptyTitle}>Chưa có giao dịch</Text>
              <Text style={styles.emptyText}>Bạn chưa có giao dịch thu gom nào.</Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const status = getPostStatus(item);
            const st = COLLECTION_STATUS[status];

            return (
              <AnimatedListItem index={index}>
                <View style={styles.card}>
                  {/* Card header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardIcon}>
                      <Ionicons name="cube-outline" size={20} color={COLLECTION.green} />
                    </View>
                    <View style={styles.cardTitleWrap}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.title || "Đơn thu gom"}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: st.dot }]} />
                        <Text style={[styles.statusText, { color: st.color }]}>
                          {COLLECTION_FLOW_STATUS_LABELS[status]}
                        </Text>
                      </View>
                    </View>

                    {/* Row action menu (hide) */}
                    <RowActionMenu
                      deleteLabel="Ẩn đơn này"
                      onDelete={async () => {
                        try {
                          await hideOwnerTransaction(item.id);
                          await load();
                        } catch (err: any) {
                          Alert.alert(
                            "Lỗi",
                            err?.response?.data?.message || "Không thể ẩn đơn",
                          );
                        }
                      }}
                    />
                  </View>

                  <View style={styles.divider} />

                  {/* Info rows */}
                  <InfoRow
                    icon="person-outline"
                    label="Người thu gom"
                    value={item.collector_full_name || "—"}
                  />
                  <InfoRow
                    icon="call-outline"
                    label="Số điện thoại"
                    value={item.collector_phone || "—"}
                  />
                  <InfoRow
                    icon="leaf-outline"
                    label="Loại phế liệu"
                    value={
                      item.waste_type
                        ? `${item.waste_type}${item.quantity_value != null ? ` · ${item.quantity_value} ${item.quantity_unit || ""}` : ""}`
                        : "—"
                    }
                  />

                  {/* Address */}
                  <View style={styles.addressRow}>
                    <Ionicons name="location-outline" size={15} color={COLLECTION.muted} />
                    <View style={styles.addressContent}>
                      <Text style={styles.infoLabel}>Địa chỉ</Text>
                      <Text style={styles.addressText}>{item.address || "—"}</Text>
                    </View>
                  </View>

                  {/* Pending notice */}
                  {item.collector_completed_at ? (
                    <View style={styles.pendingBox}>
                      <Ionicons name="time-outline" size={15} color={COLLECTION.warning} />
                      <Text style={styles.pendingText}>
                        Người thu gom báo hoàn tất lúc{" "}
                        {new Date(item.collector_completed_at).toLocaleString("vi-VN")}
                      </Text>
                    </View>
                  ) : null}

                  {/* Confirm button */}
                  {canConfirm(item) ? (
                    <Pressable
                      style={({ pressed }) => [
                        styles.confirmBtn,
                        confirmingId === item.id && styles.btnDisabled,
                        pressed && styles.btnPressed,
                      ]}
                      onPress={() => onConfirm(item.id)}
                      disabled={confirmingId === item.id}
                    >
                      {confirmingId === item.id ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                      )}
                      <Text style={styles.confirmText}>
                        {confirmingId === item.id ? "Đang xác nhận..." : "Xác nhận hoàn tất"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </AnimatedListItem>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={15} color={COLLECTION.muted} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  pendingBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLLECTION.danger,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  pendingBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  // Filter tabs
  filterScroll: {
    maxHeight: 46,
    marginBottom: 4,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: "center",
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLLECTION.surface,
    borderWidth: 1,
    borderColor: COLLECTION.border,
  },
  filterChipActive: {
    backgroundColor: COLLECTION.green,
    borderColor: COLLECTION.green,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLLECTION.muted,
  },
  filterChipTextActive: {
    color: "#fff",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLLECTION.muted,
  },
  list: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 12,
  },
  emptyWrap: {
    alignItems: "center",
    marginTop: 80,
    paddingHorizontal: 30,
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
    marginBottom: 6,
  },
  emptyText: {
    textAlign: "center",
    color: COLLECTION.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleWrap: { flex: 1 },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLLECTION.text,
    marginBottom: 5,
  },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLLECTION.border,
    marginVertical: 13,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
    gap: 8,
  },
  infoLabel: {
    width: 108,
    fontSize: 12,
    color: COLLECTION.muted,
    fontWeight: "500",
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: COLLECTION.text,
    fontWeight: "600",
    textAlign: "right",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 2,
  },
  addressContent: { flex: 1 },
  addressText: {
    marginTop: 2,
    fontSize: 13,
    color: COLLECTION.text,
    lineHeight: 19,
    fontWeight: "500",
  },
  pendingBox: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COLLECTION.warningBg,
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 12,
    padding: 11,
  },
  pendingText: {
    flex: 1,
    fontSize: 12,
    color: COLLECTION.warning,
    fontWeight: "600",
    lineHeight: 17,
  },
  confirmBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  confirmText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  btnDisabled: { opacity: 0.65 },
  btnPressed: { opacity: 0.88 },
});
