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
  Clock3,
  Package,
  Truck,
  Send,
} from "lucide-react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";

import COLORS from "../constants/colors";

import {
  likeCollectionPost,
  commentCollectionPost,
  getCollectionPostComments,
  shareCollectionPost,
} from "../services/collection_post.service";

export default function CollectionPostDetailScreen() {
  const router = useRouter();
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
    router.push({
      pathname: "/user_accept",

      params: {
        postId: post.id,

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

  if (!post) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Không tìm thấy bài đăng</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 140,
        }}
      >
        {/* USER */}
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{post.full_name?.[0] || "U"}</Text>
          </View>

          <View>
            <Text style={styles.userName}>{post.full_name}</Text>

            <Text style={styles.postTime}>♻️ Đăng bài thu gom</Text>
          </View>
        </View>

        {/* CAPTION */}
        {!!post.caption && <Text style={styles.caption}>{post.caption}</Text>}

        {/* IMAGES */}
        <View style={styles.galleryContainer}>
          {/* MAIN IMAGE */}
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
          >
            {imageList.map((image: string, index: number) => (
              <View
                key={index}
                style={{
                  width,
                  alignItems: "center",
                }}
              >
                <View>
                  <Image
                    source={{
                      uri: image,
                    }}
                    style={[
                      styles.image,
                      {
                        width: width - 32,
                      },
                    ]}
                  />

                  {/* IMAGE COUNT */}
                  {index === 0 && imageList.length > 1 && (
                    <View style={styles.imageBadge}>
                      <Text style={styles.imageBadgeText}>
                        +{imageList.length - 1}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>

          {/* THUMBNAILS */}
          {imageList.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailRow}
            >
              {imageList.map((image: string, index: number) => (
                <Image
                  key={index}
                  source={{
                    uri: image,
                  }}
                  style={styles.thumbnail}
                />
              ))}
            </ScrollView>
          )}

          {/* HINT */}
          {imageList.length > 1 && (
            <Text style={styles.swipeHint}>← Vuốt để xem thêm ảnh →</Text>
          )}
        </View>

        {/* INFO */}
        <View style={styles.infoCard}>
          <Text style={styles.title}>{post.title}</Text>

          <View style={styles.metaRow}>
            <Package size={18} color={COLORS.primary} />

            <Text style={styles.metaText}>{post.waste_type}</Text>
          </View>

          <View style={styles.metaRow}>
            <MapPin size={18} color={COLORS.textMuted} />

            <Text style={styles.metaText}>{post.address}</Text>
          </View>

          {!!post.start_date && (
            <View style={styles.metaRow}>
              <Clock3 size={18} color={COLORS.textMuted} />

              <Text style={styles.metaText}>
                {post.start_date} → {post.end_date}
              </Text>
            </View>
          )}

          {!!post.quantity_value && (
            <View style={styles.metaRow}>
              <Truck size={18} color={COLORS.textMuted} />

              <Text style={styles.metaText}>
                {post.quantity_value}
                {post.quantity_unit}
              </Text>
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

          <Text style={styles.acceptText}>Nhận thu gom</Text>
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

  userRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },

  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  avatarText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 18,
  },

  userName: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textDark,
  },

  postTime: {
    color: COLORS.textMuted,
    marginTop: 4,
  },

  caption: {
    paddingHorizontal: 20,
    fontSize: 16,
    lineHeight: 26,
    color: COLORS.textDark,
    marginBottom: 18,
  },

  image: {
    height: 340,

    borderRadius: 22,

    resizeMode: "cover",
  },

  infoCard: {
    backgroundColor: "#FFF",
    margin: 20,
    borderRadius: 24,
    padding: 20,
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 18,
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
    marginBottom: 18,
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

  swipeHint: {
    textAlign: "center",

    marginTop: 14,

    color: COLORS.textMuted,

    fontSize: 13,
  },
});
