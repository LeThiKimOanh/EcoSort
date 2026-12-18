import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { SafeAreaView } from "react-native-safe-area-context";

import CollectionHeader from "@/components/collection/CollectionHeader";
import FadeIn from "@/components/collection/FadeIn";
import RowActionMenu from "@/components/ui/RowActionMenu";
import { showAppDialog } from "@/components/ui/AppDialog";
import { useProfileContext } from "@/contexts/profile-context";
import {
  useCollectorShareStatus,
  useSharingPostIds,
} from "@/hooks/useShareCollectorLocations";
import { startCollectorShare } from "@/services/collector_location_share";
import { COLLECTION, COLLECTION_STATUS } from "@/styles/collection.theme";
import { ServiceStars } from "@/components/collection/ServiceStars";
import {
  deleteMyCollectionOffer,
  getMyCollectionOffers,
  getOwnerTransactions,
  getPostOffersForOwner,
  hideCollectorHistoryItem,
  hideOwnerTransaction,
} from "@/services/collection_post.service";
import {
  ensureChatConversation,
  getUnreadChatCounts,
} from "@/services/chat.service";
import {
  COLLECTION_FLOW_STATUS_LABELS,
  CollectionFlowStatus,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

type FilterKey = "ALL" | CollectionFlowStatus | "PENDING" | "REJECTED";

type FilterSelection = {
  requestedTab: string | undefined;
  isCollector: boolean;
  key: FilterKey;
};

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "WAITING_COLLECTOR", label: "Đơn chờ nhận thu gom" },
  { key: "COLLECTING", label: "Đang gom" },
  { key: "COMPLETED", label: "Hoàn tất" },
  { key: "CANCELLED", label: "Đã hủy" },
];

const COLLECTOR_FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Đang chờ xác nhận" },
  { key: "COLLECTING", label: "Đang gom" },
  { key: "COMPLETED", label: "Hoàn tất" },
  { key: "REJECTED", label: "Đã hủy" },
];

type OwnerTransaction = {
  id: string;
  title: string;
  status?: string;
  collection_status?: string;
  address?: string;
  collector_id?: string;
  collector_full_name?: string;
  collector_phone?: string;
  collector_avatar_url?: string | null;
  collector_rating_average?: number | null;
  collector_rating_count?: number;
  pending_collector_name?: string | null;
  pending_collector_phone?: string | null;
  pending_vehicle_type?: string | null;
  pending_service_area?: string | null;
  pending_rating_average?: number | null;
  pending_rating_count?: number;
  collector_completed_at?: string | null;
  resident_confirmed_at?: string | null;
  updated_at?: string;
  created_at?: string;
  post_updated_at?: string;
  post_id?: string;
  offer_status?: string;
  owner_full_name?: string;
  owner_phone?: string;
  has_pending_offer?: boolean;
};

function newestStamp(item: OwnerTransaction) {
  const stamps = [
    item.updated_at,
    item.created_at,
    item.post_updated_at,
    item.collector_completed_at,
  ];
  let best = 0;
  for (const value of stamps) {
    const time = value ? new Date(value).getTime() : 0;
    if (Number.isFinite(time) && time > best) best = time;
  }
  return best;
}

function byNewest(a: OwnerTransaction, b: OwnerTransaction) {
  return newestStamp(b) - newestStamp(a);
}

function resolveRequestedFilter(
  requestedTab: string | undefined,
  isCollector: boolean,
): FilterKey | null {
  if (!requestedTab) return null;

  const key = requestedTab.toUpperCase();
  if (isCollector) {
    if (key === "WAITING_COLLECTOR" || key === "PENDING") return "PENDING";
    if (key === "CANCELLED" || key === "REJECTED") return "REJECTED";
    if (key === "COLLECTING" || key === "COMPLETED" || key === "ALL") {
      return key;
    }
    return null;
  }

  if (key === "PENDING" || key === "WAITING_COLLECTOR") {
    return "WAITING_COLLECTOR";
  }
  if (key === "REJECTED" || key === "CANCELLED") return "CANCELLED";
  if (key === "COLLECTING" || key === "COMPLETED" || key === "ALL") {
    return key;
  }
  return null;
}

// ── Animated list item wrapper ──────────────────────────────────────────────
function AnimatedListItem({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  const anim = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    const animation = Animated.timing(anim, {
      toValue: 1,
      duration: 350,
      delay: Math.min(index * 80, 600),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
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

export default function MyPickupPostsScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();
  const isCollector =
    profile?.role === "collector" && profile?.collectorStatus === "approved";
  const params = useLocalSearchParams<{
    postId?: string | string[];
    tab?: string | string[];
    offerId?: string | string[];
    notice?: string | string[];
  }>();
  const focusPostId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;
  const noticeKind = Array.isArray(params.notice)
    ? params.notice[0]
    : params.notice;
  const focusIsNew = noticeKind === "new";
  const openedFromNotice = noticeKind === "new" || noticeKind === "seen";
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<OwnerTransaction[]>([]);
  const [unreadByPost, setUnreadByPost] = useState<Record<string, number>>({});
  const listRef = useRef<FlatList<OwnerTransaction>>(null);
  const [filterSelection, setFilterSelection] = useState<FilterSelection>(
    () => ({
      requestedTab,
      isCollector,
      key: resolveRequestedFilter(requestedTab, isCollector) ?? "ALL",
    }),
  );
  const filterKey =
    filterSelection.requestedTab === requestedTab &&
    filterSelection.isCollector === isCollector
      ? filterSelection.key
      : (resolveRequestedFilter(requestedTab, isCollector) ?? "ALL");
  const shareStatus = useCollectorShareStatus();
  const sharingPostIds = useSharingPostIds();

  const load = useCallback(async () => {
    try {
      if (isCollector) {
        const res = await getMyCollectionOffers();
        const rows = Array.isArray(res.data) ? res.data : [];
        setItems(
          rows.map((row: any) => ({
            id: String(row.id),
            post_id: row.post_id,
            title: row.title,
            offer_status: row.status,
            collection_status: row.collection_status,
            address: row.address,
            owner_full_name: row.owner_full_name,
            owner_phone: row.owner_phone,
            created_at: row.created_at,
            updated_at: row.updated_at,
            post_updated_at: row.post_updated_at,
          })),
        );
      } else {
        const res = await getOwnerTransactions();
        setItems(Array.isArray(res.data) ? res.data : []);
      }
      try {
        setUnreadByPost(await getUnreadChatCounts());
      } catch {
        setUnreadByPost({});
      }
    } catch (err: any) {
      showAppDialog(
        "Lỗi",
        err?.response?.data?.message || "Không tải được danh sách đơn thu gom.",
      );
    } finally {
      setLoading(false);
    }
  }, [isCollector]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const getPostStatus = (item: OwnerTransaction) =>
    normalizeCollectionFlowStatus(item.collection_status || item.status);

  const isFocusedItem = useCallback(
    (item: OwnerTransaction) =>
      !!focusPostId &&
      (item.id === focusPostId || String(item.post_id || "") === focusPostId),
    [focusPostId],
  );

  const sortedItems = useMemo(() => {
    if (!focusPostId) return items;
    return [...items].sort((a, b) =>
      isFocusedItem(a) ? -1 : isFocusedItem(b) ? 1 : 0,
    );
  }, [focusPostId, items, isFocusedItem]);

  const displayedItems = useMemo(() => {
    if (openedFromNotice && focusPostId) {
      return items.filter((item) => isFocusedItem(item));
    }
    const rows = !isCollector
      ? filterKey === "ALL"
        ? items
        : items.filter((item) => getPostStatus(item) === filterKey)
      : filterKey === "ALL"
        ? items
        : items.filter((item) => {
            const offerStatus = item.offer_status;
            const postStatus = getPostStatus(item);
            if (filterKey === "PENDING") return offerStatus === "pending";
            if (filterKey === "REJECTED") {
              return offerStatus === "rejected" || offerStatus === "cancelled";
            }
            if (filterKey === "COLLECTING") {
              return offerStatus === "accepted" && postStatus === "COLLECTING";
            }
            if (filterKey === "COMPLETED") {
              return offerStatus === "accepted" && postStatus === "COMPLETED";
            }
            return false;
          });
    return [...rows].sort(byNewest);
  }, [items, filterKey, isCollector, openedFromNotice, focusPostId]);

  useEffect(() => {
    if (!focusPostId || !displayedItems.some(isFocusedItem)) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    }, 250);
    return () => clearTimeout(timer);
  }, [focusPostId, displayedItems, isFocusedItem]);

  const collectorStatusLabel = (item: OwnerTransaction) => {
    if (item.offer_status === "pending") {
      return "Bạn đang gửi yêu cầu nhận đơn này";
    }
    if (item.offer_status === "rejected" || item.offer_status === "cancelled") {
      return "Đã hủy";
    }
    if (getPostStatus(item) === "COMPLETED") return "Hoàn tất";
    if (item.offer_status === "accepted") return "Đang gom";
    return "Đơn thu gom";
  };

  const isRejectedOffer = (item: OwnerTransaction) =>
    item.offer_status === "rejected" || item.offer_status === "cancelled";

  const openReviewOffer = async (item: OwnerTransaction) => {
    try {
      const res = await getPostOffersForOwner(item.id);
      const rows = Array.isArray(res.data) ? res.data : [];
      const pending = rows.find(
        (row: { status?: string }) => row.status === "pending",
      );
      if (!pending?.id) {
        showAppDialog(
          "Chưa có người nhận",
          "Chưa có người thu gom gửi yêu cầu cho đơn này.",
        );
        return;
      }
      router.push({
        pathname: "/offer_review",
        params: { offerId: String(pending.id) },
      });
    } catch (err: any) {
      showAppDialog(
        "Không mở được",
        err?.response?.data?.message || "Không tải được thông tin người nhận.",
      );
    }
  };

  const openOrderStatus = (item: OwnerTransaction) => {
    router.push({
      pathname: "/collection_order_status",
      params: {
        postId: String(item.id),
        collectorName: item.collector_full_name || "",
        collectorPhone: item.collector_phone || "",
      },
    });
  };

  const openReceipt = (item: OwnerTransaction) => {
    router.push({
      pathname: "/collection_receipt",
      params: {
        postId: String(item.post_id || item.id),
        collectorAvatar: item.collector_avatar_url || "",
      },
    });
  };

  const callCollector = (phone?: string | null) => {
    const value = String(phone || "").trim();
    if (!value) {
      showAppDialog("Không có số", "Người thu gom chưa có số điện thoại.");
      return;
    }
    Linking.openURL(`tel:${value}`);
  };

  const openOfferPost = (item: OwnerTransaction) => {
    if (!item.post_id) return;
    router.push({
      pathname: "/collection_post_detail",
      params: { id: String(item.post_id) },
    });
  };

  const openTransaction = (item: OwnerTransaction) => {
    if (!item.post_id) return;
    router.push({
      pathname: "/collection_transaction",
      params: { postId: String(item.post_id) },
    });
  };

  const openChat = async (item: OwnerTransaction) => {
    try {
      const targetPostId = isCollector ? item.post_id : item.id;
      if (!targetPostId) {
        showAppDialog("Không mở được chat", "Thiếu mã đơn thu gom.");
        return;
      }
      const conversation = await ensureChatConversation(targetPostId);
      router.push({
        pathname: "/chat",
        params: {
          conversationId: conversation.conversation_id,
          participantName: conversation.participant_name || "",
          postTitle: conversation.post_title || item.title || "",
        },
      });
    } catch (err: any) {
      showAppDialog(
        "Không mở được chat",
        err?.response?.data?.message ||
          "Không tải được phòng chat của đơn này.",
      );
    }
  };

  const beginShare = async (item: OwnerTransaction) => {
    const id = String(item.post_id || "");
    if (!id) return;
    const result = await startCollectorShare(id);
    if (result === "denied") {
      showAppDialog(
        "Chưa chia sẻ được",
        "Hãy cho phép EcoSort dùng vị trí để người dân thấy bạn đang đi.",
      );
      return;
    }
    if (result === "foreground") {
      showAppDialog(
        "Đang chia sẻ khi app mở",
        "Để tiếp tục khi tắt màn hình hoặc thoát app, hãy chọn Cho phép mọi lúc cho vị trí của EcoSort.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Đơn thu gom của tôi"
        subtitle={
          isCollector
            ? "Yêu cầu đã gửi tới người dân"
            : "Theo dõi đơn và xem biên lai"
        }
        style={{ marginHorizontal: 0, borderRadius: 0 }}
      />

      {isCollector && (shareStatus === "on" || shareStatus === "foreground") ? (
        <View style={styles.shareBanner}>
          <Ionicons name="navigate" size={16} color={COLLECTION.green} />
          <Text style={styles.shareText}>
            {shareStatus === "on"
              ? "Đang chia sẻ vị trí, kể cả khi thoát app. Chỉ dừng khi bấm Đã giao dịch."
              : "Đang chia sẻ khi app đang mở. Hãy cho phép vị trí mọi lúc để tiếp tục khi thoát app."}
          </Text>
        </View>
      ) : null}
      {isCollector && shareStatus === "error" ? (
        <View style={styles.shareBanner}>
          <Text style={styles.shareWarn}>
            Chưa gửi được vị trí. Khởi động lại server rồi bấm Bắt đầu thu gom
            lại.
          </Text>
        </View>
      ) : null}

      <FadeIn>
        {openedFromNotice ? null : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {(isCollector ? COLLECTOR_FILTER_TABS : FILTER_TABS).map((tab) => {
              const isActive = filterKey === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  style={[
                    styles.filterChip,
                    isActive && styles.filterChipActive,
                  ]}
                  onPress={() =>
                    setFilterSelection({
                      requestedTab,
                      isCollector,
                      key: tab.key,
                    })
                  }
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isActive && styles.filterChipTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </FadeIn>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={displayedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="file-tray-outline"
                  size={28}
                  color={COLLECTION.green}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {openedFromNotice
                  ? "Không thấy đơn này"
                  : isCollector
                    ? "Chưa có đơn thu gom"
                    : "Chưa có giao dịch"}
              </Text>
              <Text style={styles.emptyText}>
                {openedFromNotice
                  ? "Đơn trong thông báo không còn trong danh sách của bạn."
                  : isCollector
                    ? filterKey === "REJECTED"
                      ? "Chưa có đơn nào bị người dân từ chối."
                      : filterKey === "PENDING"
                        ? "Chưa có yêu cầu nào đang chờ người dân xác nhận."
                        : "Bạn chưa gửi yêu cầu thu gom nào."
                    : "Bạn chưa có giao dịch thu gom nào."}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const status = getPostStatus(item);
            const badgeStatus = !isCollector
              ? status
              : item.offer_status === "pending"
                ? "WAITING_COLLECTOR"
                : isRejectedOffer(item)
                  ? "CANCELLED"
                  : status;
            const st =
              COLLECTION_STATUS[badgeStatus] ||
              COLLECTION_STATUS.WAITING_COLLECTOR;
            const rejectedOffer = isCollector && isRejectedOffer(item);
            const showOwnerPhone =
              isCollector && item.offer_status === "accepted";

            const unreadCount =
              unreadByPost[String(item.post_id || item.id)] || 0;
            const focused = isFocusedItem(item);

            return (
              <AnimatedListItem index={index}>
                <View
                  style={[
                    styles.card,
                    focused &&
                      (focusIsNew
                        ? styles.cardFocused
                        : styles.cardFocusedSoft),
                  ]}
                >
                  {focused && focusIsNew ? (
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>Mới</Text>
                    </View>
                  ) : null}
                  {/* Card header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardIcon}>
                      <Ionicons
                        name="cube-outline"
                        size={20}
                        color={COLLECTION.green}
                      />
                    </View>
                    <View style={styles.cardTitleWrap}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.title || "Đơn thu gom"}
                      </Text>
                      <View
                        style={[styles.statusBadge, { backgroundColor: st.bg }]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: st.dot },
                          ]}
                        />
                        <Text style={[styles.statusText, { color: st.color }]}>
                          {isCollector
                            ? collectorStatusLabel(item)
                            : COLLECTION_FLOW_STATUS_LABELS[status]}
                        </Text>
                      </View>
                    </View>

                    {isCollector && rejectedOffer ? (
                      <RowActionMenu
                        deleteLabel="Xóa đơn đã hủy"
                        title="Xóa đơn đã hủy?"
                        message="Đơn này sẽ được xóa khỏi danh sách Đã hủy."
                        onDelete={async () => {
                          try {
                            await deleteMyCollectionOffer(item.id);
                            await load();
                          } catch (err: any) {
                            showAppDialog(
                              "Lỗi",
                              err?.response?.data?.message ||
                                "Không thể xóa đơn",
                            );
                          }
                        }}
                      />
                    ) : !isCollector && status === "CANCELLED" ? (
                      <RowActionMenu
                        deleteLabel="Xóa bài đã hủy"
                        title="Xóa bài đã hủy?"
                        message="Bài này sẽ được xóa khỏi danh sách Đã hủy."
                        onDelete={async () => {
                          try {
                            await hideOwnerTransaction(item.id);
                            await load();
                          } catch (err: any) {
                            showAppDialog(
                              "Lỗi",
                              err?.response?.data?.message ||
                                "Không thể xóa bài",
                            );
                          }
                        }}
                      />
                    ) : status === "COMPLETED" ? (
                      <RowActionMenu
                        deleteLabel="Ẩn khỏi danh sách"
                        confirmText="OK"
                        cancelText="Quay lại"
                        confirmStyle="default"
                        title="Ẩn khỏi danh sách?"
                        dialogTitle="Bạn có chắc muốn ẩn Đơn thu gom Đã hoàn tất này không?"
                        message="Đơn đã ẩn sẽ không thể khôi phục. Nếu muốn xem lại biên lai và thông tin của đơn thu gom bạn có thể liên hệ tổng đài Admin hỗ trợ để tra cứu. Xin cảm ơn!"
                        onDelete={async () => {
                          try {
                            if (isCollector) {
                              if (!item.post_id) return;
                              await hideCollectorHistoryItem(
                                String(item.post_id),
                              );
                            } else {
                              await hideOwnerTransaction(item.id);
                            }
                            await load();
                          } catch (err: any) {
                            showAppDialog(
                              "Không ẩn được",
                              err?.response?.data?.message ||
                                "Không ẩn được đơn này.",
                            );
                          }
                        }}
                      />
                    ) : null}
                  </View>

                  <View style={styles.divider} />

                  {!isCollector && status === "WAITING_COLLECTOR" ? (
                    item.pending_collector_name ? (
                      <>
                        <InfoRow
                          icon="person-outline"
                          label="Người thu gom"
                          value={item.pending_collector_name}
                        />
                        <InfoRow
                          icon="call-outline"
                          label="Số điện thoại"
                          value={item.pending_collector_phone || "Chưa có số"}
                        />
                        <View style={styles.scoreRow}>
                          <ServiceStars
                            average={item.pending_rating_average}
                            count={item.pending_rating_count}
                            size={16}
                          />
                        </View>
                        <InfoRow
                          icon="bicycle-outline"
                          label="Phương tiện"
                          value={item.pending_vehicle_type || "Chưa cập nhật"}
                        />
                        <InfoRow
                          icon="map-outline"
                          label="Khu vực thu gom"
                          value={item.pending_service_area || "Chưa cập nhật"}
                        />
                      </>
                    ) : (
                      <InfoRow
                        icon="person-outline"
                        label="Người thu gom"
                        value="Chưa có người nhận đơn"
                      />
                    )
                  ) : (
                    <>
                      <InfoRow
                        icon="person-outline"
                        label={isCollector ? "Người dân" : "Người thu gom"}
                        value={
                          isCollector
                            ? item.owner_full_name || "—"
                            : item.collector_full_name || "—"
                        }
                      />
                      {!isCollector &&
                      item.collector_id &&
                      (status === "COLLECTING" || status === "COMPLETED") ? (
                        <View style={styles.scoreRow}>
                          <ServiceStars
                            average={item.collector_rating_average}
                            count={item.collector_rating_count}
                            size={16}
                          />
                        </View>
                      ) : null}
                      <InfoRow
                        icon="call-outline"
                        label="Số điện thoại"
                        value={
                          isCollector
                            ? showOwnerPhone
                              ? item.owner_phone || "—"
                              : "Hiện sau khi được chấp nhận"
                            : item.collector_phone || "—"
                        }
                      />
                    </>
                  )}
                  <View style={styles.addressRow}>
                    <Ionicons
                      name="location-outline"
                      size={15}
                      color={COLLECTION.muted}
                    />
                    <View style={styles.addressContent}>
                      <Text style={styles.infoLabel}>Địa chỉ</Text>
                      <Text style={styles.addressText}>
                        {item.address || "—"}
                      </Text>
                    </View>
                  </View>

                  {!isCollector ? (
                    <View style={styles.residentBox}>
                      <View style={styles.iconRow}>
                        <Pressable
                          style={styles.roundIcon}
                          onPress={() =>
                            callCollector(
                              status === "WAITING_COLLECTOR"
                                ? item.pending_collector_phone
                                : item.collector_phone,
                            )
                          }
                          accessibilityLabel="Gọi điện"
                        >
                          <Ionicons
                            name="call-outline"
                            size={18}
                            color={COLLECTION.green}
                          />
                        </Pressable>
                        {status === "COLLECTING" || status === "CANCELLED" ? (
                          <Pressable
                            style={styles.roundIcon}
                            onPress={() => void openChat(item)}
                            accessibilityLabel={
                              status === "COLLECTING"
                                ? "Liên hệ"
                                : "Xem lịch sử chat"
                            }
                          >
                            <Ionicons
                              name="chatbubble-ellipses-outline"
                              size={18}
                              color={COLLECTION.green}
                            />
                            <ChatCountBadge count={unreadCount} />
                          </Pressable>
                        ) : null}
                      </View>
                      {status === "WAITING_COLLECTOR" &&
                      item.has_pending_offer ? (
                        <Pressable
                          style={({ pressed }) => [
                            styles.reviewBtn,
                            pressed && styles.reviewBtnPressed,
                          ]}
                          onPress={() => openReviewOffer(item)}
                        >
                          {({ pressed }) => (
                            <>
                              <Ionicons
                                name="person-add-outline"
                                size={16}
                                color={pressed ? "#fff" : COLLECTION.green}
                              />
                              <Text
                                style={[
                                  styles.reviewBtnText,
                                  pressed && styles.reviewBtnTextPressed,
                                ]}
                              >
                                Xem thông tin người nhận thu gom
                              </Text>
                            </>
                          )}
                        </Pressable>
                      ) : null}
                      {status === "COLLECTING" ? (
                        <>
                          <Text style={styles.residentNote}>
                            Người thu gom đang đến. Bạn có thể gọi, nhắn tin,
                            hoặc cập nhật địa chỉ và số điện thoại.
                          </Text>
                          <Pressable
                            style={styles.residentBtn}
                            onPress={() => openOrderStatus(item)}
                          >
                            <Text style={styles.residentBtnText}>
                              Xem tình trạng đơn thu gom
                            </Text>
                          </Pressable>
                        </>
                      ) : null}
                      {status === "COMPLETED" ? (
                        <View style={styles.completedRow}>
                          <Pressable
                            style={[
                              styles.residentBtn,
                              styles.completedReceipt,
                            ]}
                            onPress={() => openReceipt(item)}
                          >
                            <Text style={styles.residentBtnText}>
                              Xem giao dịch đã hoàn tất
                            </Text>
                          </Pressable>
                          <ChatHistoryButton
                            count={unreadCount}
                            onPress={() => void openChat(item)}
                          />
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {isCollector && item.offer_status === "pending" ? (
                    <View style={styles.pendingActions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.viewLink,
                          pressed && styles.btnPressed,
                        ]}
                        onPress={() => openOfferPost(item)}
                      >
                        <Ionicons
                          name="eye-outline"
                          size={16}
                          color={COLLECTION.green}
                        />
                        <Text style={styles.viewLinkText}>Xem bài đăng</Text>
                      </Pressable>
                    </View>
                  ) : isCollector && status === "COLLECTING" ? (
                    <View style={styles.pendingActions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.viewLink,
                          pressed && styles.btnPressed,
                        ]}
                        onPress={() => openTransaction(item)}
                      >
                        <Ionicons
                          name="receipt-outline"
                          size={16}
                          color={COLLECTION.green}
                        />
                        <Text style={styles.viewLinkText}>
                          Chi tiết giao dịch
                        </Text>
                      </Pressable>
                      <View style={styles.trailingActions}>
                        <Pressable
                          style={({ pressed }) => [
                            styles.chatIconBtn,
                            pressed && styles.btnPressed,
                          ]}
                          onPress={() => void openChat(item)}
                          accessibilityLabel="Liên hệ"
                        >
                          <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={18}
                            color={COLLECTION.green}
                          />
                          <ChatCountBadge count={unreadCount} />
                        </Pressable>
                        {sharingPostIds.includes(String(item.post_id || "")) ? (
                          <View style={styles.sharingPill}>
                            <Text style={styles.sharingPillText}>
                              Đang chia sẻ
                            </Text>
                          </View>
                        ) : (
                          <Pressable
                            style={({ pressed }) => [
                              styles.startBtn,
                              pressed && styles.btnPressed,
                            ]}
                            onPress={() => beginShare(item)}
                          >
                            <Text style={styles.startBtnText}>
                              Bắt đầu thu gom
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  ) : isCollector && status === "COMPLETED" ? (
                    <View style={styles.completedRow}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.viewLink,
                          pressed && styles.btnPressed,
                        ]}
                        onPress={() => openReceipt(item)}
                      >
                        <Ionicons
                          name="receipt-outline"
                          size={16}
                          color={COLLECTION.green}
                        />
                        <Text style={styles.viewLinkText}>Xem biên lai</Text>
                      </Pressable>
                      <ChatHistoryButton
                        count={unreadCount}
                        onPress={() => void openChat(item)}
                      />
                    </View>
                  ) : isCollector && item.offer_status === "accepted" ? (
                    <View style={styles.pendingActions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.viewLink,
                          pressed && styles.btnPressed,
                        ]}
                        onPress={() => openOfferPost(item)}
                      >
                        <Ionicons
                          name="eye-outline"
                          size={16}
                          color={COLLECTION.green}
                        />
                        <Text style={styles.viewLinkText}>Xem bài đăng</Text>
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.chatIconBtn,
                          pressed && styles.btnPressed,
                        ]}
                        onPress={() => void openChat(item)}
                        accessibilityLabel="Xem lịch sử chat"
                      >
                        <Ionicons
                          name="chatbubble-ellipses-outline"
                          size={18}
                          color={COLLECTION.muted}
                        />
                        <ChatCountBadge count={unreadCount} />
                      </Pressable>
                    </View>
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

function ChatCountBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <View style={styles.chatBadge}>
      <Text style={styles.chatBadgeText}>+{count > 99 ? 99 : count}</Text>
    </View>
  );
}

function ChatHistoryButton({
  count,
  onPress,
}: {
  count: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.chatHistoryBtn}
      onPress={onPress}
      accessibilityLabel="Lịch sử chat"
    >
      <View>
        <Ionicons
          name="chatbubble-ellipses-outline"
          size={22}
          color={COLLECTION.green}
        />
        <ChatCountBadge count={count} />
      </View>
      <Text style={styles.chatHistoryLabel}>Lịch sử chat</Text>
    </Pressable>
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
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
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
  shareBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 2,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
  },
  shareText: {
    flex: 1,
    color: COLLECTION.greenDark,
    fontSize: 13,
    fontWeight: "700",
  },
  shareWarn: { flex: 1, color: "#92400E", fontSize: 13, fontWeight: "700" },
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
  cardFocused: {
    borderWidth: 2,
    borderColor: "#087653",
    backgroundColor: "#E8F6EF",
  },
  cardFocusedSoft: {
    borderWidth: 1.5,
    borderColor: "#C5DDD0",
    backgroundColor: "#F8FBF9",
  },
  newBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 2,
    backgroundColor: "#087653",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  newBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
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
  scoreRow: { marginBottom: 9 },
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
  completedRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  completedReceipt: { flex: 1 },
  chatHistoryBtn: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 68,
    gap: 2,
  },
  chatHistoryLabel: {
    color: COLLECTION.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  pendingActions: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  residentBox: { marginTop: 12, gap: 10 },
  residentNote: {
    color: COLLECTION.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  iconRow: { flexDirection: "row", gap: 8 },
  roundIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  chatBadge: {
    position: "absolute",
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#C2410C",
    alignItems: "center",
    justifyContent: "center",
  },
  chatBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  residentBtn: {
    minHeight: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.green,
    paddingHorizontal: 12,
  },
  residentBtnText: { color: "#fff", fontWeight: "800" },
  reviewBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  reviewBtnPressed: { backgroundColor: COLLECTION.green },
  reviewBtnText: { color: COLLECTION.green, fontWeight: "800" },
  reviewBtnTextPressed: { color: "#fff" },
  viewLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingRight: 8,
  },
  viewLinkText: {
    color: COLLECTION.greenDark,
    fontSize: 13,
    fontWeight: "700",
  },
  chatIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  trailingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  startBtn: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.green,
  },
  startBtnText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  sharingPill: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  sharingPillText: {
    color: COLLECTION.greenDark,
    fontSize: 12,
    fontWeight: "800",
  },
  confirmText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  btnDisabled: { opacity: 0.65 },
  btnPressed: { opacity: 0.88 },
});
