import React, { useEffect, useMemo, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  useWindowDimensions,
} from "react-native";

import {
  Heart,
  MessageCircle,
  Share2,
  MapPin,
  Package,
  Truck,
  Send,
  ChevronLeft,
  CalendarDays,
  BadgeCheck,
} from "lucide-react-native";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";
import { useProfileContext } from "@/contexts/profile-context";

import COLORS from "../constants/colors";

import {
  likeCollectionPost,
  commentCollectionPost,
  getCollectionPostComments,
  shareCollectionPost,
} from "../services/collection_post.service";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "../services/scrap_material.service";

export default function CollectionPostDetailScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();
  const { width } = useWindowDimensions();

  const params = useLocalSearchParams();

  const post = useMemo(() => {
    return params.postData ? JSON.parse(params.postData as string) : null;
  }, [params]);

  const [comment, setComment] = useState("");

  const [comments, setComments] = useState<any[]>([]);

  const [liked, setLiked] = useState(post?.is_liked || false);

  const [likesCount, setLikesCount] = useState(post?.likes_count || 0);

  const [commentsCount, setCommentsCount] = useState(post?.comments_count || 0);

  const [sharesCount, setSharesCount] = useState(post?.shares_count || 0);
  const [priceMaterial, setPriceMaterial] = useState<ScrapMaterialPrice | null>(
    null,
  );
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceLoadError, setPriceLoadError] = useState(false);

  useEffect(() => {
    if (!post?.id) return;

    let isActive = true;
    getCollectionPostComments(post.id)
      .then((res) => {
        if (isActive) setComments(res.data || []);
      })
      .catch((err) => console.log(err));

    return () => {
      isActive = false;
    };
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;

    let isActive = true;
    getScrapMaterialPrices()
      .then((prices) => {
        if (!isActive) return;

        const normalize = (value: unknown) =>
          String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("vi");
        const wasteType = normalize(post.waste_type);
        const title = normalize(post.title);
        const exactMatch = prices.find((item) => {
          const materialName = normalize(item.name);
          return materialName === wasteType || materialName === title;
        });
        const relatedMatch = prices.find((item) => {
          const materialName = normalize(item.name);
          return materialName.length > 1 && title.includes(materialName);
        });
        const categoryByType: Record<string, string> = {
          plastic: "nhua",
          paper: "giay",
          metal: "kim loai",
          glass: "thuy tinh",
          organic: "huu co",
          electronic: "dien tu",
          general: "khac",
        };
        const categoryName = categoryByType[wasteType] || wasteType;
        const categoryPrices = prices.filter(
          (item) => normalize(item.category_name) === categoryName,
        );

        if (exactMatch || relatedMatch) {
          setPriceMaterial(exactMatch || relatedMatch || null);
        } else if (categoryPrices.length > 0) {
          const unitPrices = categoryPrices.filter(
            (item) => item.unit === categoryPrices[0].unit,
          );
          const minPrices = unitPrices
            .filter((item) => item.min_price != null && item.min_price !== "")
            .map((item) => Number(item.min_price))
            .filter(Number.isFinite);
          const maxPrices = unitPrices
            .filter((item) => item.max_price != null && item.max_price !== "")
            .map((item) => Number(item.max_price))
            .filter(Number.isFinite);
          setPriceMaterial({
            ...categoryPrices[0],
            name: categoryPrices[0].category_name || categoryPrices[0].name,
            min_price: minPrices.length ? Math.min(...minPrices) : null,
            max_price: maxPrices.length ? Math.max(...maxPrices) : null,
          });
        } else {
          setPriceMaterial(null);
        }
        setPriceLoading(false);
      })
      .catch((error) => {
        console.error("LOAD POST MATERIAL PRICE ERROR:", error);
        if (isActive) {
          setPriceLoadError(true);
          setPriceLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [post]);

  const handleLike = async () => {
    try {
      const res = await likeCollectionPost(post.id);

      if (res.liked) {
        setLiked(true);

        setLikesCount((prev: number) => prev + 1);
      } else {
        setLiked(false);

        setLikesCount((prev: number) => Math.max(prev - 1, 0));
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleSendComment = async () => {
    try {
      if (!comment.trim()) return;

      const res = await commentCollectionPost(post.id, comment);

      const newComment = {
        ...res.data,
      };

      setComments([newComment, ...comments]);

      setCommentsCount((prev: number) => prev + 1);

      setComment("");
    } catch (err) {
      console.log(err);
    }
  };

  const handleShare = async () => {
    try {
      await shareCollectionPost(post.id);

      setSharesCount((prev: number) => prev + 1);

      Alert.alert("Chia sẻ", "Đã chia sẻ bài đăng");
    } catch (err) {
      console.log(err);
    }
  };

  const handleAccept = () => {
    if (
      post?.status === "COMPLETED" ||
      post?.collection_status === "COMPLETED"
    ) {
      Alert.alert(
        "Bài đăng đã hoàn tất",
        "Bài đăng này không còn nhận yêu cầu thu gom.",
      );
      return;
    }

    const isCollector = profile?.role === "collector";
    const isApprovedCollector =
      isCollector &&
      String(profile?.collectorStatus || "").toLowerCase() === "approved";

    if (!isCollector) {
      Alert.alert(
        "Cần đăng ký người thu gom",
        "Bạn phải đăng ký trở thành người thu gom mới được nhận thu gom.",
        [
          { text: "Để sau", style: "cancel" },
          {
            text: "Đăng ký ngay",
            onPress: () => router.push("/collector-register"),
          },
        ],
      );
      return;
    }

    if (!isApprovedCollector) {
      Alert.alert(
        "Hồ sơ đang chờ duyệt",
        "Bạn cần được quản trị viên phê duyệt hồ sơ người thu gom trước khi gửi yêu cầu nhận thu gom.",
        [
          { text: "Để sau", style: "cancel" },
          {
            text: "Xem đăng ký",
            onPress: () => router.push("/collector-register"),
          },
        ],
      );
      return;
    }

    router.push({
      pathname: "/user_accept",
      params: {
        postId: String(post.id),
        postData: JSON.stringify(post),
      },
    });
  };
  const parseImages = (images: any) => {
    if (Array.isArray(images)) {
      return images;
    }

    if (typeof images === "string") {
      return images
        .replace(/[{}]/g, "")
        .split(",")
        .map((img) => img.trim())
        .filter(Boolean);
    }

    return [];
  };
  const imageList =
    parseImages(post?.images).length > 0
      ? parseImages(post.images)
      : post?.image_url
        ? [post.image_url]
        : [];
  const formatPrice = (value: number | string | null) => {
    if (value == null || value === "") return null;
    const numericValue = Number(value);
    return Number.isFinite(numericValue)
      ? numericValue.toLocaleString("vi-VN")
      : null;
  };
  const formatDate = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split("-");
    return year && month && day ? `${day}/${month}/${year}` : value;
  };
  const priceLabel = priceMaterial
    ? [
        formatPrice(priceMaterial.min_price),
        formatPrice(priceMaterial.max_price),
      ]
        .filter(Boolean)
        .join(" - ")
    : "";
  const postDescription = [post?.caption, post?.description]
    .filter(
      (value, index, values) =>
        Boolean(value) && values.indexOf(value) === index,
    )
    .join("\n\n");
  const wasteTypeLabel: Record<string, string> = {
    plastic: "Nhựa",
    paper: "Giấy",
    metal: "Kim loại",
    glass: "Thủy tinh",
    organic: "Hữu cơ",
    electronic: "Điện tử",
    general: "Khác",
  };
  const normalizeStatus = (value: unknown) =>
    String(value || "")
      .toUpperCase()
      .replace(/[ -]/g, "_");
  const detailStatus = normalizeStatus(
    post?.collection_status || post?.status || post?.flow_status,
  );
  const detailStatusLabel =
    detailStatus === "WAITING_COLLECTOR"
      ? "Chưa có người nhận"
      : detailStatus === "COLLECTING" || detailStatus === "IN_PROGRESS"
        ? "Đã có người nhận · Đang thu gom"
        : detailStatus === "COMPLETED"
          ? "Đã hoàn tất"
          : detailStatus === "CANCELLED"
            ? "Đã hủy"
            : "Đang cập nhật";
  const displayWasteType =
    wasteTypeLabel[String(post?.waste_type || "").toLowerCase()] ||
    post?.waste_type;
  const secondsAgo = Number(post?.seconds_ago);
  const postTime =
    Number.isFinite(secondsAgo) && post?.seconds_ago != null
      ? secondsAgo < 60
        ? "Vừa đăng"
        : secondsAgo < 3600
          ? `${Math.floor(secondsAgo / 60)} phút trước`
          : secondsAgo < 86400
            ? `${Math.floor(secondsAgo / 3600)} giờ trước`
            : `${Math.floor(secondsAgo / 86400)} ngày trước`
      : "Bài đăng thu gom";

  if (!post) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Không tìm thấy bài đăng</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Quay lại"
        >
          <ChevronLeft size={24} color={COLORS.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết bài đăng</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 140,
        }}
      >
        {/* IMAGES */}
        <View style={styles.galleryContainer}>
          {imageList.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
              >
                {imageList.map((image: string, index: number) => (
                  <View
                    key={`${image}-${index}`}
                    style={{ width, alignItems: "center" }}
                  >
                    <View>
                      <Image
                        source={{ uri: image }}
                        style={[styles.image, { width: width - 32 }]}
                      />
                      {index === 0 && imageList.length > 1 && (
                        <View style={styles.imageBadge}>
                          <Text style={styles.imageBadgeText}>
                            1/{imageList.length}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </ScrollView>

              {imageList.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbnailRow}
                >
                  {imageList.map((image: string, index: number) => (
                    <Image
                      key={`${image}-thumbnail-${index}`}
                      source={{ uri: image }}
                      style={styles.thumbnail}
                    />
                  ))}
                </ScrollView>
              )}
            </>
          ) : (
            <View style={[styles.image, styles.emptyImage]}>
              <Package size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyImageText}>Chưa có hình ảnh</Text>
            </View>
          )}
        </View>

        <View style={styles.infoCard}>
          <View style={styles.authorRow}>
            {post.avatar_url ? (
              <Image
                source={{ uri: post.avatar_url }}
                style={styles.authorAvatar}
              />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {post.full_name?.[0] || "U"}
                </Text>
              </View>
            )}
            <View style={styles.authorDetails}>
              <Text style={styles.userName}>
                {post.full_name || "Người dùng"}
              </Text>
              <Text style={styles.postTime}>{postTime}</Text>
            </View>
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleGroup}>
              <Text style={styles.title}>{post.title || displayWasteType}</Text>
              {!!displayWasteType &&
                post.title &&
                post.title !== displayWasteType && (
                  <Text style={styles.subtitle}>{displayWasteType}</Text>
                )}
            </View>
            <View
              style={[
                styles.statusBadge,
                detailStatus === "COLLECTING" || detailStatus === "IN_PROGRESS"
                  ? styles.statusBadgeCollecting
                  : detailStatus === "COMPLETED"
                    ? styles.statusBadgeCompleted
                    : null,
              ]}
            >
              <BadgeCheck
                size={15}
                color={
                  detailStatus === "COLLECTING" ||
                  detailStatus === "IN_PROGRESS"
                    ? "#1767B2"
                    : detailStatus === "COMPLETED"
                      ? "#047857"
                      : "#16845B"
                }
              />
              <Text
                style={[
                  styles.statusText,
                  detailStatus === "COLLECTING" ||
                  detailStatus === "IN_PROGRESS"
                    ? styles.statusTextCollecting
                    : detailStatus === "COMPLETED"
                      ? styles.statusTextCompleted
                      : null,
                ]}
              >
                {detailStatusLabel}
              </Text>
            </View>
          </View>

          <View style={styles.priceBlock}>
            <Text style={styles.priceTitle}>Giá tham khảo</Text>
            {priceMaterial && priceLabel ? (
              <Text style={styles.priceValue}>
                {priceLabel} VND/{priceMaterial.unit}
              </Text>
            ) : (
              <Text style={styles.priceUnavailable}>
                {priceLoading
                  ? "Đang tải giá tham khảo..."
                  : priceLoadError
                    ? "Không tải được giá tham khảo"
                    : "Chưa có giá cho vật liệu này"}
              </Text>
            )}
          </View>

          {!!post.quantity_value && (
            <View style={styles.detailRow}>
              <Package size={19} color={COLORS.textMuted} />
              <View style={styles.detailTextGroup}>
                <Text style={styles.detailLabel}>Số lượng</Text>
                <Text style={styles.metaText}>
                  {post.quantity_value} {post.quantity_unit || ""}
                </Text>
              </View>
            </View>
          )}

          {!!post.address && (
            <View style={styles.detailRow}>
              <MapPin size={19} color={COLORS.textMuted} />
              <View style={styles.detailTextGroup}>
                <Text style={styles.detailLabel}>Địa điểm</Text>
                <Text style={styles.metaText}>{post.address}</Text>
              </View>
            </View>
          )}

          {!!(post.start_date || post.end_date) && (
            <View style={styles.detailRow}>
              <CalendarDays size={19} color={COLORS.textMuted} />
              <View style={styles.detailTextGroup}>
                <Text style={styles.detailLabel}>Thời gian thu gom</Text>
                <Text style={styles.metaText}>
                  {post.start_date
                    ? formatDate(post.start_date)
                    : "Chưa xác định"}
                  {post.end_date ? ` → ${formatDate(post.end_date)}` : ""}
                </Text>
              </View>
            </View>
          )}

          {!!postDescription && (
            <View style={styles.descriptionBlock}>
              <Text style={styles.detailLabel}>Mô tả</Text>
              <Text style={styles.description}>{postDescription}</Text>
            </View>
          )}
        </View>

        {/* SOCIAL ACTIONS */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
            <Heart
              size={22}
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

          <TouchableOpacity style={styles.actionButton}>
            <MessageCircle size={22} color={COLORS.textDark} />

            <Text style={styles.actionText}>Bình luận</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Share2 size={22} color={COLORS.textDark} />

            <Text style={styles.actionText}>Chia sẻ</Text>
          </TouchableOpacity>
        </View>

        {/* SOCIAL COUNT */}
        <View style={styles.socialInfo}>
          <Text style={styles.socialText}>❤️ {likesCount}</Text>

          <Text style={styles.socialText}>💬 {commentsCount}</Text>

          <Text style={styles.socialText}>↗️ {sharesCount}</Text>
        </View>

        {/* COMMENTS */}
        <View style={styles.commentSection}>
          <Text style={styles.commentTitle}>Bình luận</Text>

          {/* INPUT */}
          <View style={styles.commentInputRow}>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Viết bình luận..."
              style={styles.commentInput}
            />

            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendComment}
            >
              <Send size={18} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* COMMENT LIST */}
          {comments.map((item: any) => (
            <View key={item.id} style={styles.commentItem}>
              <View style={styles.commentAvatar}>
                <Text style={styles.commentAvatarText}>
                  {(item.full_name || "U")[0]}
                </Text>
              </View>

              <View style={styles.commentBubble}>
                <Text style={styles.commentUser}>{item.full_name}</Text>

                <Text style={styles.commentContent}>{item.content}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ACCEPT */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.acceptButton} onPress={handleAccept}>
          <Truck size={20} color="#FFF" />

          <Text style={styles.acceptText}>Gửi yêu cầu nhận thu gom</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    paddingHorizontal: 16,
    backgroundColor: "#FFF",
  },

  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: COLORS.textDark,
    fontSize: 16,
    fontWeight: "800",
  },

  headerSpacer: {
    width: 40,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  authorAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },

  avatarText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 16,
  },

  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  authorDetails: {
    flex: 1,
    marginLeft: 12,
  },

  userName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textDark,
  },

  postTime: {
    color: COLORS.textMuted,
    marginTop: 3,
    fontSize: 12,
  },

  image: {
    height: 300,
    borderRadius: 22,
    resizeMode: "cover",
  },

  emptyImage: {
    width: "90%",
    backgroundColor: "#E8EEE8",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 10,
  },

  emptyImageText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },

  infoCard: {
    backgroundColor: "#FFF",
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 24,
    padding: 18,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 14,
  },

  titleGroup: {
    flex: 1,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textMuted,
    marginTop: 3,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.textDark,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E6F5ED",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusText: {
    color: "#16845B",
    fontSize: 11,
    fontWeight: "800",
  },
  statusBadgeCollecting: {
    backgroundColor: "#E0F0FF",
  },
  statusTextCollecting: {
    color: "#1767B2",
  },
  statusBadgeCompleted: {
    backgroundColor: "#D1FAE5",
  },
  statusTextCompleted: {
    color: "#047857",
  },

  priceBlock: {
    borderRadius: 16,
    backgroundColor: "#F0F7F2",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 17,
  },

  priceTitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: "700",
  },

  priceValue: {
    color: COLORS.primary,
    fontSize: 21,
    lineHeight: 29,
    fontWeight: "800",
    marginTop: 3,
  },

  priceUnavailable: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    marginBottom: 15,
  },

  detailTextGroup: {
    flex: 1,
  },

  detailLabel: {
    color: COLORS.textDark,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 2,
  },

  descriptionBlock: {
    borderTopWidth: 1,
    borderTopColor: "#EEF0EC",
    paddingTop: 14,
    marginTop: 1,
  },

  description: {
    color: COLORS.textMuted,
    lineHeight: 20,
    marginTop: 4,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },

  metaText: {
    color: COLORS.textMuted,
    flex: 1,
    lineHeight: 22,
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFF",
    paddingVertical: 18,
    marginHorizontal: 20,
    borderRadius: 20,
  },

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  actionText: {
    color: COLORS.textDark,
    fontWeight: "600",
  },

  socialInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginTop: 16,
  },

  socialText: {
    color: COLORS.textMuted,
    fontWeight: "600",
  },

  commentSection: {
    marginTop: 24,
    paddingHorizontal: 20,
  },

  commentTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 18,
    color: COLORS.textDark,
  },

  commentInputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },

  commentInput: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginRight: 12,
  },

  sendButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  commentItem: {
    flexDirection: "row",
    marginBottom: 18,
  },

  commentAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  commentAvatarText: {
    color: "#FFF",
    fontWeight: "700",
  },

  commentBubble: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 14,
  },

  commentUser: {
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 6,
  },

  commentContent: {
    color: COLORS.textMuted,
    lineHeight: 22,
  },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 36,
  },

  acceptButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },

  acceptText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 16,
  },
  galleryContainer: {
    marginBottom: 12,
  },

  imageBadge: {
    position: "absolute",

    top: 16,

    right: 16,

    backgroundColor: "rgba(0,0,0,0.7)",

    paddingHorizontal: 14,

    paddingVertical: 8,

    borderRadius: 999,
  },

  imageBadgeText: {
    color: "#FFF",

    fontWeight: "800",

    fontSize: 16,
  },

  thumbnailRow: {
    paddingHorizontal: 16,

    marginTop: 14,

    gap: 10,
  },

  thumbnail: {
    width: 72,

    height: 72,

    borderRadius: 16,

    marginRight: 10,
  },
});
