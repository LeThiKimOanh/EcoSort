import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { showAppDialog } from "@/components/ui/AppDialog";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  deleteNotification,
  deleteNotifications,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/services/notification.service";
import { useProfileContext } from "@/contexts/profile-context";

function pickupTabForNotification(
  type: string,
  action: string,
  metadata: Record<string, unknown> | null,
) {
  const status = typeof metadata?.status === "string" ? metadata.status : "";
  if (type === "collector_offer_received" || action === "view_offer") {
    return "WAITING_COLLECTOR";
  }
  if (type === "collector_offer_accepted") return "COLLECTING";
  if (type === "collector_marked_completed") return "COMPLETED";
  if (type === "resident_confirmed_completed") return "COMPLETED";
  if (
    type === "collector_offer_rejected" ||
    type === "collector_post_cancelled" ||
    type === "collector_transaction_cancelled"
  ) {
    return "CANCELLED";
  }
  if (type === "collector_offer_cancelled") return "WAITING_COLLECTOR";
  if (type === "admin_transaction_updated") {
    if (status === "COMPLETED") return "COMPLETED";
    if (status === "CANCELLED") return "CANCELLED";
    if (status === "COLLECTING") return "COLLECTING";
    if (status === "WAITING_COLLECTOR") return "WAITING_COLLECTOR";
    return "ALL";
  }
  if (action === "view_assigned_post") return "COLLECTING";
  if (action === "view_owner_transactions") return "COMPLETED";
  if (typeof metadata?.tab === "string" && metadata.tab) return metadata.tab;
  return null;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { refreshUnreadCount } = useProfileContext();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [itemSheet, setItemSheet] = useState<NotificationItem | null>(null);

  const handleMetadataNavigation = (item: NotificationItem) => {
    const metadata =
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : null;
    const action = typeof metadata?.action === "string" ? metadata.action : "";

    if (action === "view_collector_subscription") {
      router.push("/collector-subscription");
      return;
    }

    if (action === "view_chat") {
      router.push({
        pathname: "/chat",
        params: {
          conversationId:
            typeof metadata?.conversationId === "string"
              ? metadata.conversationId
              : "",
          postTitle:
            typeof metadata?.postTitle === "string" ? metadata.postTitle : "",
        },
      });
      return;
    }

    // Thông báo từ hệ thống revoke không có action field, nhận diện qua type
    const notifType = item.type as string;
    if (!action && (notifType === "collector_revoke_approved" || notifType === "collector_revoke_rejected" || notifType === "collector_revoked_by_admin")) {
      let decreeType = "revoked_by_admin";
      if (notifType === "collector_revoke_approved") decreeType = "approved";
      else if (notifType === "collector_revoke_rejected") decreeType = "rejected";
      router.push({
        pathname: "/revoke_decree",
        params: {
          type: decreeType,
          reason: typeof metadata?.reason === "string" ? metadata.reason : (typeof metadata?.adminNote === "string" ? metadata.adminNote : item.body ?? ""),
          violations: JSON.stringify(Array.isArray(metadata?.violations) ? metadata.violations : []),
          reviewedBy: typeof metadata?.reviewedBy === "string" ? metadata.reviewedBy : "",
          revokedAt: typeof metadata?.revokedAt === "string" ? metadata.revokedAt : "",
        },
      });
      return;
    }

    const notice = item.read ? "seen" : "new";
    const orderTab = pickupTabForNotification(notifType, action, metadata);
    if (notifType === "collector_arrived" || action === "view_collector_arrival") {
      router.push({
        pathname: "/collection_order_status",
        params: {
          postId: metadata?.postId ? String(metadata.postId) : "",
          collectorName: metadata?.collectorName ? String(metadata.collectorName) : "",
          collectorPhone: metadata?.collectorPhone ? String(metadata.collectorPhone) : "",
        },
      });
      return;
    }
    if (orderTab) {
      router.push({
        pathname: "/my_pickup_posts",
        params: {
          tab: orderTab,
          postId: metadata?.postId ? String(metadata.postId) : "",
          offerId: metadata?.offerId ? String(metadata.offerId) : "",
          notice,
        },
      });
      return;
    }

    if (notifType === "post_approved") {
      router.push({
        pathname: "/(tabs)/collection_post",
        params: {
          postId: metadata?.postId ? String(metadata.postId) : "",
          notice,
        },
      });
      return;
    }

    if (
      action === "view_collection_post" ||
      notifType === "post_liked" ||
      notifType === "post_commented"
    ) {
      router.push({
        pathname: "/collection_post_detail",
        params: {
          id: metadata?.postId ? String(metadata.postId) : "",
          notice,
        },
      });
      return;
    }

    if (action === "view_revoke_detail" || action === "view_revoke_decree") {
      const notifType = item.type as string;
      let decreeType = "revoked_by_admin";
      if (notifType === "collector_revoke_approved") decreeType = "approved";
      else if (notifType === "collector_revoke_rejected") decreeType = "rejected";

      router.push({
        pathname: "/revoke_decree",
        params: {
          type: decreeType,
          reason: typeof metadata?.reason === "string" ? metadata.reason : (typeof metadata?.adminNote === "string" ? metadata.adminNote : item.body ?? ""),
          violations: JSON.stringify(Array.isArray(metadata?.violations) ? metadata.violations : []),
          reviewedBy: typeof metadata?.reviewedBy === "string" ? metadata.reviewedBy : "",
          revokedAt: typeof metadata?.revokedAt === "string" ? metadata.revokedAt : "",
        },
      });
    }
  };

  const hasViewAction = (item: NotificationItem) => {
    const metadata =
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : null;
    const action = typeof metadata?.action === "string" ? metadata.action : "";
    const revokeTypes = ["collector_revoke_approved", "collector_revoke_rejected", "collector_revoked_by_admin"];
    return (
      pickupTabForNotification(item.type, action, metadata) != null ||
      action === "view_chat" ||
      action === "view_collector_subscription" ||
      action === "view_collection_post" ||
      action === "view_revoke_detail" ||
      action === "view_revoke_decree" ||
      item.type === "post_approved" ||
      item.type === "post_liked" ||
      item.type === "post_commented" ||
      revokeTypes.includes(item.type as string)
    );
  };

  const load = useCallback(async () => {
    try {
      const data = await fetchNotifications({ limit: 50 });
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const toggleSelected = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const onPressRow = async (item: NotificationItem) => {
    if (selectionMode) {
      toggleSelected(item.id);
      return;
    }
    if (!item.read) {
      try {
        await markNotificationRead(item.id);
        setItems((prev) =>
          prev.map((n) =>
            n.id === item.id
              ? { ...n, read: true, readAt: new Date().toISOString() }
              : n
          )
        );
        await refreshUnreadCount();
      } catch {
        /* ignore */
      }
    }
    handleMetadataNavigation(item);
  };

  const onMarkAllReadFromMenu = async () => {
    setHeaderMenuOpen(false);
    try {
      await markAllNotificationsRead();
      setItems((prev) =>
        prev.map((n) => ({
          ...n,
          read: true,
          readAt: n.readAt ?? new Date().toISOString(),
        }))
      );
      await refreshUnreadCount();
    } catch {
      showAppDialog("Lỗi", "Không thể cập nhật trạng thái đã đọc.");
    }
  };

  const enterSelectionMode = () => {
    setHeaderMenuOpen(false);
    setSelectionMode(true);
    setSelectedIds([]);
  };

  const onBulkDelete = () => {
    if (selectedIds.length === 0) return;
    showAppDialog(
      "Xóa thông báo",
      `Bạn có chắc muốn xóa ${selectedIds.length} thông báo đã chọn?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteNotifications(selectedIds);
              setItems((prev) =>
                prev.filter((n) => !selectedIds.includes(n.id))
              );
              exitSelectionMode();
              await refreshUnreadCount();
            } catch {
              showAppDialog("Lỗi", "Không thể xóa thông báo.");
            }
          },
        },
      ]
    );
  };

  const markItemReadFromSheet = async (item: NotificationItem) => {
    setItemSheet(null);
    if (item.read) return;
    try {
      await markNotificationRead(item.id);
      setItems((prev) =>
        prev.map((n) =>
          n.id === item.id
            ? { ...n, read: true, readAt: new Date().toISOString() }
            : n
        )
      );
      await refreshUnreadCount();
    } catch {
      showAppDialog("Lỗi", "Không thể đánh dấu đã đọc.");
    }
  };

  const deleteItemFromSheet = (item: NotificationItem) => {
    setItemSheet(null);
    showAppDialog("Xóa thông báo", "Xóa thông báo này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteNotification(item.id);
            setItems((prev) => prev.filter((n) => n.id !== item.id));
            await refreshUnreadCount();
          } catch {
            showAppDialog("Lỗi", "Không thể xóa thông báo.");
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {selectionMode ? "Chọn thông báo" : "Thông báo"}
        </Text>
        {!selectionMode ? (
          <Pressable
            onPress={() => setHeaderMenuOpen(true)}
            style={styles.headerIconBtn}
            hitSlop={8}
          >
            <Ionicons name="menu-outline" size={24} color="#111827" />
          </Pressable>
        ) : (
          <Pressable onPress={exitSelectionMode} style={styles.headerIconBtn}>
            <Text style={styles.headerDone}>Xong</Text>
          </Pressable>
        )}
      </View>

      {selectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionHint}>
            Đã chọn {selectedIds.length} thông báo
          </Text>
          <Pressable
            style={[
              styles.deleteBulkBtn,
              selectedIds.length === 0 && styles.deleteBulkBtnDisabled,
            ]}
            onPress={onBulkDelete}
            disabled={selectedIds.length === 0}
          >
            <Ionicons name="trash-outline" size={18} color="#fff" />
            <Text style={styles.deleteBulkText}>Xóa</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0A704F" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 28 },
          ]}
          ListEmptyComponent={
            <Text style={styles.empty}>Chưa có thông báo nào.</Text>
          }
          renderItem={({ item }) => (
            <View
              style={[styles.row, !item.read && styles.rowUnread]}
            >
              {selectionMode && (
                <Pressable
                  onPress={() => toggleSelected(item.id)}
                  style={styles.checkboxHit}
                  hitSlop={6}
                >
                  <Ionicons
                    name={
                      selectedIds.includes(item.id)
                        ? "checkbox"
                        : "square-outline"
                    }
                    size={22}
                    color={
                      selectedIds.includes(item.id) ? "#16A34A" : "#94A3B8"
                    }
                  />
                </Pressable>
              )}
              <Pressable
                style={styles.rowMain}
                onPress={() => onPressRow(item)}
              >
                <View style={styles.iconWrap}>
                  <Ionicons
                    name="notifications"
                    size={20}
                    color={item.read ? "#94A3B8" : "#0A704F"}
                  />
                </View>
                <View style={styles.textWrap}>
                  <View style={styles.titleRow}>
                    <Text style={styles.rowTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {!selectionMode && (
                      <Pressable
                        onPress={() => setItemSheet(item)}
                        style={styles.itemMenuBtn}
                        hitSlop={10}
                      >
                        <Ionicons
                          name="ellipsis-vertical"
                          size={18}
                          color="#64748B"
                        />
                      </Pressable>
                    )}
                  </View>
                  {item.body ? (
                    <Text style={styles.rowBody} numberOfLines={3}>
                      {item.body}
                    </Text>
                  ) : null}
                  {hasViewAction(item) ? (
                    <Pressable style={styles.viewBtn} onPress={() => onPressRow(item)}>
                      <Text style={styles.viewBtnText}>Xem</Text>
                    </Pressable>
                  ) : null}
                  <Text style={styles.rowTime}>
                    {new Date(item.createdAt).toLocaleString("vi-VN")}
                  </Text>
                </View>
              </Pressable>
            </View>
          )}
        />
      )}

      <Modal
        visible={headerMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHeaderMenuOpen(false)}
      >
        <View style={styles.menuModalRoot}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setHeaderMenuOpen(false)}
          />
          <View
            style={[
              styles.headerMenuCard,
              {
                top: insets.top + 62,
                maxWidth: Math.min(300, windowWidth - 48),
              },
            ]}
          >
            <Pressable
              style={styles.menuOption}
              onPress={onMarkAllReadFromMenu}
            >
              <Ionicons
                name="checkmark-circle"
                size={22}
                color="#16A34A"
                style={styles.menuOptionIcon}
              />
              <Text style={styles.menuOptionText}>
                Đánh dấu tất cả là đã đọc
              </Text>
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable style={styles.menuOption} onPress={enterSelectionMode}>
              <Ionicons
                name="checkbox-outline"
                size={22}
                color="#0F172A"
                style={styles.menuOptionIcon}
              />
              <Text style={styles.menuOptionText}>Chọn nhiều</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={itemSheet !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setItemSheet(null)}
      >
        <View style={[styles.sheetModalRoot, { paddingBottom: insets.bottom + 18 }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setItemSheet(null)}
          />
          <View style={styles.sheetCard}>
            {itemSheet && !itemSheet.read && (
              <>
                <Pressable
                  style={styles.sheetRow}
                  onPress={() => markItemReadFromSheet(itemSheet)}
                >
                  <Ionicons name="checkmark-done-outline" size={22} color="#0A704F" />
                  <Text style={styles.sheetRowText}>Đánh dấu đã đọc</Text>
                </Pressable>
                <View style={styles.sheetDivider} />
              </>
            )}
            {itemSheet && (
              <Pressable
                style={styles.sheetRow}
                onPress={() => deleteItemFromSheet(itemSheet)}
              >
                <Ionicons name="trash-outline" size={22} color="#DC2626" />
                <Text style={[styles.sheetRowText, styles.sheetRowDanger]}>
                  Xóa thông báo
                </Text>
              </Pressable>
            )}
            <View style={styles.sheetDivider} />
            <Pressable
              style={styles.sheetRow}
              onPress={() => setItemSheet(null)}
            >
              <Text style={[styles.sheetRowText, styles.sheetCancel]}>Hủy</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7F5",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    columnGap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    lineHeight: 26,
  },
  headerIconBtn: {
    minWidth: 44,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  headerDone: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0A704F",
  },
  selectionBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#E8F8EF",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  selectionHint: {
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "500",
    flex: 1,
    paddingRight: 8,
  },
  deleteBulkBtn: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
    backgroundColor: "#DC2626",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  deleteBulkBtnDisabled: {
    opacity: 0.45,
  },
  deleteBulkText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingTop: 4,
    gap: 12,
  },
  empty: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 48,
    fontSize: 15,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5EBE6",
    overflow: "hidden",
    shadowColor: "#0D3927",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  rowUnread: {
    borderColor: "#B7E0C8",
    backgroundColor: "#F3FBF6",
  },
  checkboxHit: {
    paddingLeft: 10,
    paddingTop: 14,
    paddingRight: 4,
  },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 14,
    columnGap: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#E4F2E8",
    alignItems: "center",
    justifyContent: "center",
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    columnGap: 8,
  },
  rowTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    lineHeight: 20,
    paddingRight: 4,
  },
  itemMenuBtn: {
    padding: 2,
    marginTop: -2,
    marginRight: -4,
  },
  rowBody: {
    marginTop: 4,
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
  },
  rowTime: {
    marginTop: 6,
    fontSize: 11,
    color: "#94A3B8",
  },
  viewBtn: {
    marginTop: 8,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 12,
    backgroundColor: "#0A704F",
  },
  viewBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  menuModalRoot: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.35)",
  },
  headerMenuCard: {
    position: "absolute",
    right: 20,
    backgroundColor: "#fff",
    borderRadius: 14,
    minWidth: 260,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    columnGap: 12,
  },
  menuOptionIcon: {
    marginTop: 1,
  },
  menuOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
    lineHeight: 20,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 12,
  },
  sheetModalRoot: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(23, 60, 45, 0.45)",
    paddingHorizontal: 20,
  },
  sheetCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5EBE6",
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 12,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  sheetRowText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0F172A",
  },
  sheetRowDanger: {
    color: "#DC2626",
  },
  sheetCancel: {
    textAlign: "center",
    flex: 1,
    color: "#64748B",
    fontWeight: "600",
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E2E8F0",
  },
});
