/**
 * my_collection_history.tsx
 *
 * Standalone (outside tab stack) version of "Lịch sử bài đăng thu gom".
 * Navigate here from collection_hub so Tab Cá nhân stack is never touched.
 */

import React, { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import {
  AlertTriangle,
  ChevronRight,
  Clock3,
  Heart,
  MapPin,
  MessageCircle,
  Recycle,
  X,
} from "lucide-react-native";

import CollectionHeader from "@/components/collection/CollectionHeader";
import UserAvatar from "@/components/UserAvatar";
import {
  deleteMyHistoryPost,
  getCollectionPostComments,
  getMyCollectionPosts,
} from "../services/collection_post.service";
import { COLLECTION } from "@/styles/collection.theme";
import { showAppDialog } from "@/components/ui/AppDialog";
import { normalizeCollectionFlowStatus } from "@/utils/collection-status";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

const WASTE_LABEL: Record<string, string> = {
  plastic: "Nhựa",
  nhua: "Nhựa",
  paper: "Giấy",
  giay: "Giấy",
  metal: "Kim loại",
  "kim loai": "Kim loại",
  glass: "Thủy tinh",
  "thuy tinh": "Thủy tinh",
  organic: "Hữu cơ",
  "huu co": "Hữu cơ",
  electronic: "Rác thải điện tử",
  hazardous: "Rác thải nguy hại",
  general: "Khác",
  other: "Khác",
  khac: "Khác",
};

function plainKey(value?: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function wasteLabel(value?: string) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return WASTE_LABEL[plainKey(raw)] || raw;
}

function statusLook(status: string) {
  switch (status) {
    case "WAITING_COLLECTOR":
      return { bg: "#FFF1D6", text: "#B96B00", label: "Chưa có người nhận" };
    case "COLLECTING":
      return {
        bg: "#E0F0FF",
        text: "#1767B2",
        label: "Đã có người nhận · Đang thu gom",
      };
    case "COMPLETED":
      return { bg: "#D1FAE5", text: "#047857", label: "Đã hoàn tất" };
    case "CANCELLED":
      return { bg: "#FEE2E2", text: "#B91C1C", label: "Đã hủy" };
    default:
      return { bg: "#EEF2F7", text: "#475569", label: "Đang cập nhật" };
  }
}

function formatTimeAgo(seconds?: number) {
  if (!seconds) return "Vừa xong";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days} ngày trước`;
  if (hours > 0) return `${hours} giờ trước`;
  if (minutes > 0) return `${minutes} phút trước`;
  return "Vừa xong";
}

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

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
      duration: 380,
      delay: Math.min(index * 60, 600),
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIconWrap}>
        <Ionicons
          name="document-text-outline"
          size={48}
          color={COLLECTION.accent}
        />
      </View>
      <Text style={styles.emptyTitle}>Chưa có bài đăng nào</Text>
      <Text style={styles.emptySubtitle}>
        Các bài đăng thu gom của bạn sẽ xuất hiện ở đây.
      </Text>
    </View>
  );
}

export default function MyCollectionHistoryScreen() {
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const loadPosts = useCallback(async () => {
    try {
      const res = await getMyCollectionPosts();
      const rows = Array.isArray(res.data) ? res.data : [];
      setPosts(rows.filter((row: any) => !(row.deleted_at && row.owner_hidden_at)));
    } catch (err) {
      console.error("LOAD MY POSTS ERROR:", err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPosts();
    }, [loadPosts]),
  );

  const openComments = async (postId: string) => {
    setCommentPostId(postId);
    setComments([]);
    setCommentsLoading(true);
    try {
      const res = await getCollectionPostComments(postId);
      const payload = res?.data ?? res;
      setComments(Array.isArray(payload) ? payload : payload?.data || []);
    } catch (err) {
      console.log(err);
      setCommentPostId(null);
      showAppDialog("Lỗi", "Không thể tải bình luận.");
    } finally {
      setCommentsLoading(false);
    }
  };

  const openDetail = (item: any) => {
    router.push({
      pathname: "/collection_post_detail",
      params: { id: String(item.id), fromHistory: "1" },
    });
  };

  const purgePost = (item: any) => {
    showAppDialog(
      "Xóa bài này?",
      "Bài sẽ mất khỏi lịch sử và cả bảng tin.",
      [
        { text: "Không", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await deleteMyHistoryPost(String(item.id));
                setPosts((prev) => prev.filter((row) => row.id !== item.id));
              } catch (err: any) {
                showAppDialog(
                  "Không xóa được",
                  err?.response?.data?.message || "Thử lại sau.",
                );
              }
            })();
          },
        },
      ],
    );
  };

  const renderCard = ({ item, index }: { item: any; index: number }) => {
    const images =
      item.images?.length > 0
        ? item.images
        : item.image_url
          ? [item.image_url]
          : [];
    const cover = images[0];
    const flow = normalizeCollectionFlowStatus(
      item.collection_status || item.status,
    );
    const look = item.deleted_at
      ? { bg: "#FEE2E2", text: "#B91C1C", label: "Đã gỡ khỏi bảng tin" }
      : statusLook(flow);
    const canPurge = flow === "COMPLETED" || flow === "CANCELLED";
    const location = item.current_location_name || item.address || "Chưa cập nhật địa chỉ";
    const category = wasteLabel(item.waste_type);
    const quantity =
      item.quantity_value != null && item.quantity_value !== ""
        ? `${Number(item.quantity_value)}${item.quantity_unit ? ` ${item.quantity_unit}` : ""}`
        : "";
    const avatar = item.avatar_url
      ? resolveAvatarDisplayUrl(item.avatar_url)
      : undefined;

    return (
      <AnimatedCard index={index}>
        <View style={styles.postCard}>
          <View style={styles.postHeader}>
            <UserAvatar
              uri={avatar}
              fallbackName={item.full_name}
              size={48}
              style={styles.avatar}
            />
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {item.full_name || "Người dùng"}
              </Text>
              <Text style={styles.postTime} numberOfLines={2}>
                {formatTimeAgo(Number(item.seconds_ago))}
                {item.address ? ` · ${item.address}` : ""}
              </Text>
            </View>
            {canPurge ? (
              <TouchableOpacity
                accessibilityLabel="Xóa bài đăng"
                style={styles.moreButton}
                onPress={() => purgePost(item)}
              >
                <Text style={styles.moreText}>•••</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.moreButton} />
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => openDetail(item)}
            style={styles.postContent}
          >
            {cover ? (
              <Image source={{ uri: cover }} style={styles.postImage} />
            ) : (
              <View style={[styles.postImage, styles.imagePlaceholder]}>
                <Recycle size={34} color="#0B9B72" />
                <Text style={styles.placeholderText}>Bài đăng thu gom</Text>
              </View>
            )}

            <View style={styles.postDetails}>
              <Text style={styles.postTitle} numberOfLines={2}>
                {item.title || "Bài đăng thu gom"}
              </Text>

              <View style={[styles.statusBadge, { backgroundColor: look.bg }]}>
                {flow === "WAITING_COLLECTOR" && !item.deleted_at ? (
                  <AlertTriangle size={13} color={look.text} />
                ) : null}
                <Text style={[styles.statusText, { color: look.text }]}>
                  {look.label}
                </Text>
              </View>

              {!!category && (
                <View style={styles.wasteTypePill}>
                  <Recycle size={14} color="#07845D" />
                  <Text style={styles.wasteTypeText}>{category}</Text>
                </View>
              )}

              {!!quantity && (
                <Text style={styles.quantityText}>{`Số lượng: ${quantity}`}</Text>
              )}

              <View style={styles.locationRow}>
                <MapPin size={15} color="#16845C" />
                <Text style={styles.locationText} numberOfLines={2}>
                  {location}
                </Text>
              </View>

              {!!item.start_date && (
                <View style={styles.dateRow}>
                  <Clock3 size={14} color="#16845C" />
                  <Text style={styles.dateText} numberOfLines={2}>
                    {formatDate(item.start_date)}
                    {item.end_date ? ` → ${formatDate(item.end_date)}` : ""}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {!!item.caption && (
            <Text style={styles.caption} numberOfLines={2}>
              {item.caption}
            </Text>
          )}

          <View style={styles.socialRow}>
            <View style={styles.socialAction}>
              <Heart size={18} color="#64748B" />
              <Text style={styles.socialCount}>{item.likes_count || 0}</Text>
            </View>
            <TouchableOpacity
              style={styles.socialAction}
              onPress={() => void openComments(String(item.id))}
              accessibilityLabel="Xem bình luận"
            >
              <MessageCircle size={18} color="#64748B" />
              <Text style={styles.socialCount}>{item.comments_count ?? 0}</Text>
            </TouchableOpacity>
            <View style={styles.footerSpacer} />
            <TouchableOpacity
              style={styles.detailLink}
              onPress={() => openDetail(item)}
              accessibilityLabel="Xem chi tiết bài đăng"
            >
              <Text style={styles.detailLinkText}>Xem chi tiết</Text>
              <ChevronRight size={14} color="#087653" />
            </TouchableOpacity>
          </View>
        </View>
      </AnimatedCard>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <CollectionHeader
        title="Lịch sử bài đăng"
        subtitle="Tất cả bài đăng thu gom của bạn"
        style={{ marginHorizontal: 0, borderRadius: 0 }}
      />

      <FlatList
        data={posts}
        keyExtractor={(item: any) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          posts.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={<EmptyState />}
        renderItem={renderCard}
      />

      <Modal
        visible={commentPostId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCommentPostId(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setCommentPostId(null)}
        >
          <Pressable style={styles.commentCard} onPress={() => {}}>
            <View style={styles.commentHeader}>
              <Text style={styles.commentTitle}>Bình luận</Text>
              <TouchableOpacity
                onPress={() => setCommentPostId(null)}
                accessibilityLabel="Đóng bình luận"
                hitSlop={8}
              >
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            {commentsLoading ? (
              <View style={styles.commentLoading}>
                <ActivityIndicator color="#0BA879" />
              </View>
            ) : (
              <ScrollView
                style={styles.commentList}
                showsVerticalScrollIndicator={false}
              >
                {comments.length === 0 ? (
                  <Text style={styles.commentEmpty}>Chưa có bình luận.</Text>
                ) : (
                  comments.map((commentItem: any) => {
                    const rawAvatar =
                      commentItem.avatar_url ||
                      commentItem.avatarUrl ||
                      commentItem.profile_image_url;
                    const name =
                      commentItem.full_name ||
                      commentItem.fullName ||
                      "Người dùng";
                    return (
                      <View
                        key={String(commentItem.id ?? `${name}-${commentItem.content}`)}
                        style={styles.commentItem}
                      >
                        <UserAvatar
                          uri={
                            rawAvatar
                              ? resolveAvatarDisplayUrl(rawAvatar)
                              : undefined
                          }
                          fallbackName={name}
                          size={36}
                          style={styles.commentAvatar}
                        />
                        <View style={styles.commentBubble}>
                          <Text style={styles.commentUser}>{name}</Text>
                          <Text style={styles.commentContent}>
                            {commentItem.content}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  listContent: {
    paddingTop: 12,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  postCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    marginHorizontal: 12,
    marginBottom: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E4EEE8",
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0px 4px 14px rgba(24, 60, 90, 0.05)" } as any)
      : {
          shadowColor: "#183C5A",
          shadowOpacity: 0.04,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        }),
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    gap: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#DDF5E9",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    color: "#075B37",
    fontWeight: "800",
  },
  postTime: {
    fontSize: 12,
    lineHeight: 17,
    color: "#77858A",
    marginTop: 4,
  },
  moreButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 1,
  },
  postContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    minWidth: 0,
  },
  postImage: {
    width: 120,
    height: 196,
    flexShrink: 0,
    borderRadius: 17,
    marginTop: 12,
    backgroundColor: "#E6F4ED",
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  placeholderText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#07845D",
  },
  postDetails: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
    gap: 9,
  },
  postTitle: {
    color: "#454846",
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "800",
  },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  wasteTypePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#E0F8EC",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  wasteTypeText: {
    color: "#07845D",
    fontSize: 12,
    fontWeight: "800",
  },
  quantityText: {
    fontSize: 13,
    color: "#17643F",
    fontWeight: "800",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 3,
  },
  locationText: {
    flex: 1,
    color: "#64748B",
    fontSize: 11,
    lineHeight: 17,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateText: {
    flex: 1,
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
  },
  caption: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F0F3F1",
    fontSize: 12,
    lineHeight: 18,
    color: "#64748B",
  },
  socialRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F0F3F6",
    marginTop: 12,
    paddingTop: 10,
    gap: 18,
  },
  socialAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 26,
  },
  socialCount: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  commentCard: {
    maxHeight: "72%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 16,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0px 16px 40px rgba(15, 23, 42, 0.18)" } as any)
      : {
          shadowColor: "#0F172A",
          shadowOpacity: 0.18,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
          elevation: 8,
        }),
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  commentTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#142943",
  },
  commentLoading: {
    paddingVertical: 28,
    alignItems: "center",
  },
  commentList: {
    maxHeight: 360,
  },
  commentEmpty: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 13,
    paddingVertical: 24,
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#DDF5E9",
    overflow: "hidden",
  },
  commentBubble: {
    flex: 1,
    backgroundColor: "#F5F9F6",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  commentUser: {
    fontSize: 12,
    fontWeight: "800",
    color: "#087653",
    marginBottom: 3,
  },
  commentContent: {
    fontSize: 13,
    lineHeight: 19,
    color: "#334155",
  },
  footerSpacer: {
    flex: 1,
  },
  detailLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  detailLinkText: {
    color: "#087653",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyWrap: {
    alignItems: "center",
    padding: 24,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLLECTION.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLLECTION.soft,
    textAlign: "center",
    lineHeight: 20,
  },
});
