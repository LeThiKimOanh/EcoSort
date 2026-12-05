import React, { useEffect, useRef, useState } from "react";

import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import {
  deleteMyHistoryPost,
  getMyCollectionPosts,
} from "../../../services/collection_post.service";
import {
  collectionFlowStatusLabel,
  normalizeCollectionFlowStatus,
  wasteTypeLabelVi,
} from "@/utils/collection-status";
import { showAppDialog } from "@/components/ui/AppDialog";

// ─── Design tokens ───────────────────────────────────────────────────────────
const C = {
  primaryGreen: "#166534",
  accentGreen: "#22C55E",
  lightGreen: "#DCFCE7",
  bg: "#F8FAF8",
  surface: "#FFFFFF",
  textPrimary: "#1F2937",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",
  border: "#E5E7EB",
};

const { width } = Dimensions.get("window");

// ─── Animated Card wrapper ────────────────────────────────────────────────────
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

  const opacity = anim;
  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

// ─── Approval badge ───────────────────────────────────────────────────────────
function ApprovalBadge({ status }: { status: string }) {
  const configs: Record<string, { bg: string; color: string; label: string }> =
    {
      APPROVED: { bg: "#DCFCE7", color: "#166534", label: "Đã duyệt" },
      REJECTED: { bg: "#FFF1F2", color: "#B91C1C", label: "Từ chối" },
    };
  const cfg = configs[status] ?? {
    bg: "#FFFBEB",
    color: "#B45309",
    label: "Chờ duyệt",
  };

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

// ─── Collection status badge ──────────────────────────────────────────────────
function CollectionBadge({
  collectionStatus,
  statusFallback,
}: {
  collectionStatus?: string;
  statusFallback?: string;
}) {
  const key = normalizeCollectionFlowStatus(
    collectionStatus || statusFallback,
  );
  const label = collectionFlowStatusLabel(collectionStatus || statusFallback);

  const configs: Record<string, { bg: string; color: string }> = {
    COLLECTING: { bg: "#EFF6FF", color: "#1D4ED8" },
    COMPLETED: { bg: "#F0FDF4", color: "#166534" },
    CANCELLED: { bg: "#FFF1F2", color: "#B91C1C" },
    WAITING_COLLECTOR: { bg: "#FFFBEB", color: "#B45309" },
  };
  const cfg = configs[key] ?? { bg: "#FFFBEB", color: "#B45309" };

  return (
    <View style={[styles.collectionBadge, { backgroundColor: cfg.bg }]}>
      <View style={[styles.dot, { backgroundColor: cfg.color }]} />
      <Text style={[styles.collectionBadgeText, { color: cfg.color }]}>
        {label}
      </Text>
    </View>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name="document-text-outline" size={48} color={C.accentGreen} />
      </View>
      <Text style={styles.emptyTitle}>Chưa có bài đăng nào</Text>
      <Text style={styles.emptySubtitle}>
        Các bài đăng thu gom của bạn sẽ xuất hiện ở đây.
      </Text>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function PostHistoryScreen() {
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);

  const loadPosts = async () => {
    try {
      const res = await getMyCollectionPosts();
      setPosts(res.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchPosts = async () => {
      try {
        const res = await getMyCollectionPosts();
        const rows = Array.isArray(res.data) ? res.data : [];
        if (active) {
          setPosts(rows.filter((row: any) => !(row.deleted_at && row.owner_hidden_at)));
        }
      } catch (err) {
        console.error("LOAD MY POSTS ERROR:", err);
      }
    };
    void fetchPosts();
    return () => {
      active = false;
    };
  }, []);

  const renderImages = (images: string[]) => {
    if (!images || images.length === 0) return null;
    if (images.length === 1) {
      return (
        <Image
          source={{ uri: images[0] }}
          style={styles.singleImage}
          resizeMode="cover"
        />
      );
    }
    return (
      <FlatList
        data={images}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => i.toString()}
        renderItem={({ item }) => (
          <Image source={{ uri: item }} style={styles.multiImage} />
        )}
      />
    );
  };

  const renderCard = ({ item, index }: { item: any; index: number }) => {
    const images =
      item.images?.length > 0
        ? item.images
        : item.image_url
          ? [item.image_url]
          : [];

    return (
      <AnimatedCard index={index}>
        <View style={styles.card}>
          {/* Images */}
          {renderImages(images)}

          {/* Content */}
          <View style={styles.content}>
            {/* Badge row */}
            <View style={styles.badgeRow}>
              {item.deleted_at ? (
                <View style={[styles.badge, { backgroundColor: "#FEE2E2" }]}>
                  <Text style={[styles.badgeText, { color: "#B91C1C" }]}>
                    Bài đăng đã bị xóa
                  </Text>
                </View>
              ) : (
                <>
                  <ApprovalBadge status={item.approval_status} />
                  <CollectionBadge
                    collectionStatus={item.collection_status}
                    statusFallback={item.status}
                  />
                </>
              )}
            </View>

            {/* Title */}
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>

            {/* Caption */}
            {!!item.caption && (
              <Text style={styles.caption} numberOfLines={2}>
                {item.caption}
              </Text>
            )}

            {/* Divider */}
            <View style={styles.divider} />

            {/* Info rows */}
            <View style={styles.infoBox}>
              <InfoRow
                icon="leaf-outline"
                iconColor={C.accentGreen}
                text={wasteTypeLabelVi(item.waste_type)}
              />
              <InfoRow
                icon="location-outline"
                iconColor="#3B82F6"
                text={item.address}
              />
              <InfoRow
                icon="call-outline"
                iconColor="#F59E0B"
                text={item.contact_phone || "Không có"}
              />
              <InfoRow
                icon="calendar-outline"
                iconColor="#EF4444"
                text={new Date(item.created_at).toLocaleDateString("vi-VN")}
              />
            </View>
            {normalizeCollectionFlowStatus(item.collection_status || item.status) ===
              "COMPLETED" ||
            normalizeCollectionFlowStatus(item.collection_status || item.status) ===
              "CANCELLED" ? (
              <TouchableOpacity
                style={styles.purgeBtn}
                onPress={() => {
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
                }}
              >
                <Text style={styles.purgeText}>Xóa bài</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/collection_post_detail",
                  params: { id: String(item.id), fromHistory: "1" },
                })
              }
            >
              <Text style={styles.openText}>Xem lại ›</Text>
            </TouchableOpacity>
          </View>
        </View>
      </AnimatedCard>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={C.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Lịch sử bài đăng</Text>
          <Text style={styles.headerSubtitle}>
            Tất cả bài đăng thu gom của bạn
          </Text>
        </View>

        {/* Spacer to balance back button */}
        <View style={{ width: 36 }} />
      </View>

      {/* List */}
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
    </SafeAreaView>
  );
}

// ─── Info row helper ──────────────────────────────────────────────────────────
function InfoRow({
  icon,
  iconColor,
  text,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  iconColor: string;
  text: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={15} color={iconColor} />
      <Text style={styles.infoText} numberOfLines={2}>
        {text}
      </Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.bg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: C.textMuted,
    marginTop: 2,
  },

  // List
  listContent: {
    padding: 16,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },

  // Card
  card: {
    backgroundColor: C.surface,
    borderRadius: 20,
    marginBottom: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  singleImage: {
    width: "100%",
    height: 200,
  },
  multiImage: {
    width: width * 0.72,
    height: 200,
    marginRight: 2,
  },

  content: {
    padding: 16,
  },

  // Badge row
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  purgeBtn: {
    alignSelf: "flex-start",
    marginTop: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  purgeText: { color: "#B91C1C", fontWeight: "700", fontSize: 13 },
  openText: {
    marginTop: 8,
    color: "#166534",
    fontWeight: "700",
    fontSize: 13,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  collectionBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  collectionBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },

  // Text
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: C.textPrimary,
    marginBottom: 6,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
    marginBottom: 2,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 12,
  },

  // Info
  infoBox: {
    gap: 10,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
  },

  // Empty state
  emptyWrap: {
    alignItems: "center",
    padding: 24,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: C.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
