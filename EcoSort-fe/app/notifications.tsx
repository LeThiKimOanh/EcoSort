import { useCallback, useMemo, useRef, useState } from "react";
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

type NoticeTab = "ALL" | "POST" | "ORDER" | "CHAT" | "ACCOUNT";

const NOTICE_TABS: { key: NoticeTab; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "POST", label: "Bài đăng" },
  { key: "ORDER", label: "Đơn thu gom" },
  { key: "CHAT", label: "Tin nhắn" },
  { key: "ACCOUNT", label: "Tài khoản" },
];

const POST_TYPES = new Set([
  "post_approved",
  "post_rejected",
  "post_deleted",
  "post_liked",
  "post_commented",
]);

const ORDER_TYPES = new Set([
  "collector_offer_received",
  "collector_offer_cancelled",
  "collector_offer_rejected",
  "collector_offer_accepted",
  "collector_post_cancelled",
  "collector_marked_completed",
  "resident_confirmed_completed",
  "collector_transaction_cancelled",
  "admin_transaction_updated",
  "collection_rated",
]);

const ACCOUNT_TYPES = new Set([
  "collector_request_submitted",
  "collector_approved",
  "collector_rejected",
  "collector_revoke_submitted",
  "collector_revoke_approved",
  "collector_revoke_rejected",
  "collector_revoked_by_admin",
  "collector_revoke_locked",
  "collector_payment_submitted",
  "collector_payment_confirmed",
  "collector_payment_rejected",
  "collector_subscription_expired",
  "collector_subscription_expiring",
]);

function noticeTabOf(type: string): NoticeTab | null {
  if (type === "collector_arrived") return null;
  if (POST_TYPES.has(type)) return "POST";
  if (ORDER_TYPES.has(type)) return "ORDER";
  if (type === "chat_message") return "CHAT";
  if (ACCOUNT_TYPES.has(type)) return "ACCOUNT";
  return "ALL";
}

function noticeIcon(type: string): keyof typeof Ionicons.glyphMap {
  if (type === "post_liked") return "heart-outline";
  if (type === "post_commented") return "chatbubble-outline";
  if (POST_TYPES.has(type)) return "document-text-outline";
  if (type === "collection_rated") return "star-outline";
  if (type === "chat_message") return "chatbubbles-outline";
  if (
    type.startsWith("collector_payment_") ||
    type.startsWith("collector_subscription_")
  ) {
    return "card-outline";
  }
  if (ACCOUNT_TYPES.has(type)) return "person-circle-outline";
  if (ORDER_TYPES.has(type)) return "cube-outline";
  return "notifications-outline";
}

function tabLabel(tab: NoticeTab) {
  return NOTICE_TABS.find((item) => item.key === tab)?.label || "Thông báo";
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
  const [tab, setTab] = useState<NoticeTab>("ALL");
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const loadingMoreRef = useRef(false);
  const PAGE_SIZE = 40;

  const handleMetadataNavigation = (item: NotificationItem) => {
    const metadata =
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : null;
    const action = typeof metadata?.action === "string" ? metadata.action : "";

    if (
      action === "view_collector_subscription" ||
      item.type === "collector_payment_submitted" ||
      item.type === "collector_payment_confirmed" ||
      item.type === "collector_payment_rejected" ||
      item.type === "collector_subscription_expired" ||
      item.type === "collector_subscription_expiring"
    ) {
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
    if (action === "view_collection_rating" || notifType === "collection_rated") {
      router.push({
        pathname: "/collection_rating_received",
        params: {
          postId: metadata?.postId ? String(metadata.postId) : "",
        },
      });
      return;
    }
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

    if (notifType === "post_deleted") {
      router.push("/my_collection_history");
      return;
    }

    if (
      action === "view_collection_post" ||
      notifType === "post_liked" ||
      notifType === "post_commented" ||
      notifType === "post_rejected"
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
      item.type === "collector_payment_submitted" ||
      item.type === "collector_payment_confirmed" ||
      item.type === "collector_payment_rejected" ||
      item.type === "collector_subscription_expired" ||
      item.type === "collector_subscription_expiring" ||
      action === "view_collection_rating" ||
      action === "view_collection_post" ||
      item.type === "collection_rated" ||
      action === "view_revoke_detail" ||
      action === "view_revoke_decree" ||
      item.type === "post_approved" ||
      item.type === "post_liked" ||
      item.type === "post_commented" ||
      item.type === "post_rejected" ||
      item.type === "post_deleted" ||
      revokeTypes.includes(item.type as string)
    );
  };

  const load = useCallback(async (offset = 0) => {
    try {
      const data = await fetchNotifications({ limit: PAGE_SIZE, offset });
      setHasMore(data.length === PAGE_SIZE);
      setItems((prev) => {
        if (offset === 0) return data;
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...data.filter((item) => !seen.has(item.id))];
      });
    } catch {
      if (offset === 0) setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
      loadingMoreRef.current = false;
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
    void load(0);
  };

  const loadMore = () => {
    if (loading || refreshing || !hasMore || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    void load(items.length);
  };

  const inboxItems = useMemo(
    () => items.filter((item) => item.type !== "collector_arrived"),
    [items],
  );

  const visibleItems = useMemo(() => {
    if (tab === "ALL") return inboxItems;
    return inboxItems.filter((item) => noticeTabOf(item.type) === tab);
  }, [inboxItems, tab]);

  const unreadByTab = useMemo(() => {
    const counts: Record<NoticeTab, number> = {
      ALL: 0,
      POST: 0,
      ORDER: 0,
      CHAT: 0,
      ACCOUNT: 0,
    };
    for (const item of inboxItems) {
      if (item.read) continue;
      counts.ALL += 1;
      const group = noticeTabOf(item.type);
      if (group && group !== "ALL") counts[group] += 1;
    }
    return counts;
  }, [inboxItems]);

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

      <View style={styles.tabs}>
        {NOTICE_TABS.map((item) => {
          const active = tab === item.key;
          const unread = unreadByTab[item.key];
          return (
            <Pressable
              key={item.key}
              style={[styles.tab, active && styles.tabOn]}
              onPress={() => {
                setTab(item.key);
                setSelectedIds([]);
              }}
            >
              <Text
                style={[styles.tabText, active && styles.tabTextOn]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {item.label}
              </Text>
              {unread > 0 ? (
                <View style={[styles.tabBadge, active && styles.tabBadgeOn]}>
                  <Text style={[styles.tabBadgeText, active && styles.tabBadgeTextOn]}>
                    {unread > 9 ? "9+" : unread}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0A704F" />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={visibleItems}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 28 },
          ]}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color="#0A704F" style={styles.moreSpinner} />
            ) : undefined
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {tab === "ALL"
                ? "Chưa có thông báo nào."
                : `Chưa có thông báo trong mục ${tabLabel(tab)}.`}
            </Text>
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
                <View style={[styles.iconWrap, !item.read && styles.iconWrapNew]}>
                  <Ionicons
                    name={noticeIcon(item.type)}
                    size={20}
                    color={item.read ? "#94A3B8" : "#0A704F"}
                  />
                </View>
                <View style={styles.textWrap}>
                  {tab === "ALL" &&
                  noticeTabOf(item.type) &&
                  noticeTabOf(item.type) !== "ALL" ? (
                    <Text style={styles.kind}>{tabLabel(noticeTabOf(item.type) as NoticeTab)}</Text>
                  ) : null}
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
    marginBottom: 12,
    columnGap: 10,
  },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 8,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 36,
    paddingHorizontal: 4,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  tabOn: {
    backgroundColor: "#0A704F",
    borderColor: "#0A704F",
  },
  tabText: { flexShrink: 1, color: "#334155", fontSize: 12, fontWeight: "700", textAlign: "center" },
  tabTextOn: { color: "#fff" },
  tabBadge: {
    position: "absolute",
    top: -6,
    right: -2,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeOn: { backgroundColor: "#fff" },
  tabBadgeText: { color: "#0A704F", fontSize: 11, fontWeight: "800" },
  tabBadgeTextOn: { color: "#0A704F" },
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
  list: { flex: 1 },
  listContent: {
    paddingTop: 4,
    gap: 12,
  },
  moreSpinner: { marginVertical: 16 },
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
  kind: {
    color: "#0A704F",
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 2,
  },
  iconWrapNew: { backgroundColor: "#E7F6EF" },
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
