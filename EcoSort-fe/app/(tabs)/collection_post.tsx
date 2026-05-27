import React, { useEffect, useState, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";

import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
} from "react-native";

import {
  Heart,
  MessageCircle,
  Share2,
  MapPin,
  Clock3,
  Package,
  Truck,
  Plus,
} from "lucide-react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { useRouter } from "expo-router";

import {
  getCollectionPosts,
  likeCollectionPost,
  shareCollectionPost,
  createCollectionOffer,
} from "../../services/collection_post.service";

import COLORS from "../../constants/colors";
import { useProfileContext } from "@/contexts/profile-context";
import {
  COLLECTION_FLOW_STATUS_LABELS,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

const statusColor = (raw?: string) => {
  const status = normalizeCollectionFlowStatus(raw);
  switch (status) {
    case "WAITING_COLLECTOR":
      return { bg: "#DCFCE7", text: "#166534" };
    case "COLLECTING":
      return { bg: "#DBEAFE", text: "#1D4ED8" };
    case "COMPLETED":
      return { bg: "#D1FAE5", text: "#047857" };
    case "CANCELLED":
      return { bg: "#FEE2E2", text: "#B91C1C" };
    default:
      return { bg: "#E5E7EB", text: "#374151" };
  }
};

export default function CollectionPostsScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();

  const [posts, setPosts] = useState([]);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchPosts();
    }, []),
  );

  const fetchPosts = async () => {
    try {
      const res = await getCollectionPosts();

      setPosts(res.data || []);
    } catch (err) {
      console.log(err);
    }
  };
  const formatTimeAgo = (seconds: number) => {
    if (!seconds) return "Vừa xong";

    const minutes = Math.floor(seconds / 60);

    const hours = Math.floor(minutes / 60);

    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} ngày trước`;

    if (hours > 0) return `${hours} giờ trước`;

    if (minutes > 0) return `${minutes} phút trước`;

    return "Vừa xong";
  };
  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";
  const canSendOffer = isApprovedCollector;

  const handleAccept = async (item: any) => {
    try {
      await createCollectionOffer(item.id);
      Alert.alert("Thành công", "Đã gửi yêu cầu nhận đơn tới người dân.");
      fetchPosts();
    } catch (err: any) {
      Alert.alert(
        "Lỗi",
        err?.response?.data?.message || "Không gửi được yêu cầu nhận đơn",
      );
    }
  };

  const normalizeImages = (images: any, imageUrl?: string) => {
    let parsed: string[] = [];

    /* ARRAY */
    if (Array.isArray(images)) {
      parsed = images;
    } else if (typeof images === "string") {
      /* STRING */
      try {
        parsed = JSON.parse(images);
      } catch {
        parsed = images.replace(/[{}]/g, "").split(",");
      }
    }

    parsed = parsed.filter(
      (img) =>
        typeof img === "string" && img.trim() !== "" && img.startsWith("http"),
    );

    if (parsed.length === 0 && imageUrl) {
      parsed = [imageUrl];
    }

    return parsed;
  };
  const renderImages = (images: string[], item: any) => {
    if (!images?.length) return null;

    const previewImages = images.slice(0, 3);

    return (
      <TouchableOpacity
        activeOpacity={0.95}
        onPress={() =>
          router.push({
            pathname: "/collection_post_detail",

            params: {
              id: item.id,

              postData: JSON.stringify({
                ...item,

                images: normalizeImages(item.images, item.image_url),
              }),
            },
          })
        }
      >
        <View style={styles.imageGrid}>
          {previewImages.map((image: string, index: number) => (
            <View key={index} style={styles.imageWrapper}>
              <Image
                source={{
                  uri: image,
                }}
                style={styles.feedImage}
              />

              {index === 2 && images.length > 3 && (
                <View style={styles.overlay}>
                  <Text style={styles.overlayText}>+{images.length - 3}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </TouchableOpacity>
    );
  };
  const handleLike = async (postId: string) => {
    try {
      const alreadyLiked = likedPosts.includes(postId);

      if (alreadyLiked) return;

      /* UI LIKE */
      setLikedPosts([...likedPosts, postId]);

      /* UPDATE COUNT LOCAL */
      setPosts((prev: any) =>
        prev.map((post: any) => {
          if (post.id === postId) {
            return {
              ...post,

              likes_count: (post.likes_count || 0) + 1,
            };
          }

          return post;
        }),
      );

      /* API */
      await likeCollectionPost(postId);
    } catch (err) {
      console.log(err);
    }
  };

  const handleComment = (item: any) => {
    router.push({
      pathname: "/collection_post_detail",

      params: {
        id: item.id,

        postData: JSON.stringify(item),
      },
    });
  };

  const handleShare = async (item: any) => {
    try {
      /* UPDATE UI */
      setPosts((prev: any) =>
        prev.map((post: any) => {
          if (post.id === item.id) {
            return {
              ...post,

              shares_count: (post.shares_count || 0) + 1,
            };
          }

          return post;
        }),
      );

      /* API */
      await shareCollectionPost(item.id);

      Alert.alert("Chia sẻ", "Đã chia sẻ bài đăng");
    } catch (err) {
      console.log(err);
    }
  };

  const renderItem = ({ item }: any) => {
    const liked = likedPosts.includes(item.id);
    const postStatus = normalizeCollectionFlowStatus(
      item.collection_status || item.status,
    );
    const formatDate = (value?: string) => {
      if (!value) return "";

      const date = new Date(value);

      return date.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    };
    return (
      <View style={styles.card}>
        {/* USER */}
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.full_name?.[0] || "U"}</Text>
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {item.full_name || "Người dùng"}
            </Text>

            <Text style={styles.postTime}>
              {formatTimeAgo(Number(item.seconds_ago))}
            </Text>
          </View>
        </View>

        {/* CAPTION */}
        {!!item.caption && <Text style={styles.caption}>{item.caption}</Text>}

        {/* IMAGES */}
        {renderImages(normalizeImages(item.images, item.image_url), item)}

        {/* INFO */}
        <View style={styles.infoBox}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusColor(postStatus).bg,
              },
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color: statusColor(postStatus).text,
                },
              ]}
            >
              {COLLECTION_FLOW_STATUS_LABELS[postStatus]}
            </Text>
          </View>
          <Text style={styles.title}>{item.title}</Text>

          <View style={styles.metaRow}>
            <Package size={16} color={COLORS.primary} />

            <Text style={styles.metaText}>{item.waste_type}</Text>
          </View>

          <View style={styles.metaRow}>
            <MapPin size={16} color={COLORS.textMuted} />

            <Text style={styles.metaText}>{item.address}</Text>
            {!!item.current_location_name && (
              <View style={styles.metaRow}>
                <MapPin size={16} color={COLORS.primary} />

                <Text style={styles.metaText}>
                  {item.current_location_name}
                </Text>
              </View>
            )}
          </View>

          {!!item.start_date && (
            <View style={styles.metaRow}>
              <Clock3 size={16} color={COLORS.textMuted} />

              <Text style={styles.metaText}>
                {formatDate(item.start_date)}

                {item.end_date ? ` → ${formatDate(item.end_date)}` : ""}
              </Text>
            </View>
          )}
        </View>

        {/* SOCIAL COUNT */}
        <View style={styles.socialInfo}>
          <Text style={styles.socialText}>❤️ {item.likes_count || 0}</Text>

          <Text style={styles.socialText}>💬 {item.comments_count ?? 0}</Text>

          <Text style={styles.socialText}>↗️ {item.shares_count || 0}</Text>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleLike(item.id)}
          >
            <Heart
              size={20}
              color={liked ? "#FF3040" : COLORS.textDark}
              fill={liked ? "#FF3040" : "transparent"}
            />

            <Text
              style={[
                styles.actionText,

                liked && {
                  color: "#FF3040",
                },
              ]}
            >
              Thích
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleComment(item)}
          >
            <MessageCircle size={20} color={COLORS.textDark} />

            <Text style={styles.actionText}>Bình luận</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleShare(item)}
          >
            <Share2 size={20} color={COLORS.textDark} />

            <Text style={styles.actionText}>Chia sẻ</Text>
          </TouchableOpacity>
        </View>

        {/* ACCEPT */}
        {canSendOffer && postStatus === "WAITING_COLLECTOR" ? (
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => handleAccept(item)}
          >
            <Truck size={20} color="#FFF" />

            <Text style={styles.acceptText}>Gửi yêu cầu nhận thu gom</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Cộng đồng thu gom</Text>
          <Text style={styles.headerSubtitle}>
            Kết nối người cần tái chế và người thu gom ♻️
          </Text>
        </View>

        {isApprovedCollector ? (
          <View style={styles.collectorHintBox}>
            <Truck size={15} color="#0A704F" />
            <Text style={styles.collectorHint}>
              Chỉ có thể gửi yêu cầu ở bài “Chờ người nhận”.
            </Text>
          </View>
        ) : null}
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item: any) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.9}
        onPress={() => router.push("/create_post")}
      >
        <Plus size={22} color="#FFF" />
        <Text style={styles.fabText}>Tạo bài đăng</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
    backgroundColor: "#F8FAFC",
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 6,
  },

  headerSubtitle: {
    color: "#64748B",
    lineHeight: 21,
    fontSize: 14,
    fontWeight: "500",
  },

  collectorHintBox: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  collectorHint: {
    flex: 1,
    color: "#0A704F",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 130,
    gap: 18,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    paddingVertical: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 4,
  },

  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    marginBottom: 14,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#0A704F",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 18,
  },

  userInfo: {
    marginLeft: 12,
    flex: 1,
  },

  userName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },

  postTime: {
    color: "#94A3B8",
    marginTop: 4,
    fontSize: 12,
    fontWeight: "600",
  },

  caption: {
    paddingHorizontal: 18,
    color: "#334155",
    lineHeight: 24,
    fontSize: 15,
    marginBottom: 16,
    fontWeight: "500",
  },

  imageGrid: {
    paddingHorizontal: 18,
    flexDirection: "row",
    gap: 10,
  },

  imageWrapper: {
    position: "relative",
  },

  feedImage: {
    width: 120,
    height: 120,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
  },

  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,23,42,0.55)",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
  },

  overlayText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
  },

  infoBox: {
    marginHorizontal: 18,
    marginTop: 16,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EEF2F7",
    borderRadius: 20,
    padding: 14,
  },

  statusBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    marginBottom: 12,
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },

  title: {
    fontSize: 21,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 14,
    lineHeight: 28,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
    gap: 8,
  },

  metaText: {
    color: "#64748B",
    flex: 1,
    lineHeight: 21,
    fontSize: 13,
    fontWeight: "600",
  },

  socialInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    marginTop: 16,
  },

  socialText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 18,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#EEF2F7",
    paddingVertical: 14,
  },

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  actionText: {
    color: "#334155",
    fontWeight: "700",
    fontSize: 13,
  },

  acceptButton: {
    marginTop: 18,
    marginHorizontal: 18,
    backgroundColor: "#0A704F",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    shadowColor: "#0A704F",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 5,
  },

  acceptText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 15,
  },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 96,
    backgroundColor: "#0A704F",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderRadius: 999,
    gap: 9,
    shadowColor: "#0A704F",
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 8,
  },

  fabText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 14,
  },

  imageRow: {
    flexDirection: "row",
    gap: 12,
  },

  multiImage: {
    width: 260,
    height: 240,
    borderRadius: 22,
  },

  type: {
    color: "#0A704F",
    fontWeight: "800",
    marginBottom: 8,
  },

  address: {
    color: "#64748B",
    marginBottom: 8,
    lineHeight: 22,
  },

  meta: {
    color: "#0F172A",
    marginBottom: 6,
  },
});
