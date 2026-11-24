/**
 * my_collection_history.tsx
 *
 * Standalone (outside tab stack) version of "Lịch sử bài đăng thu gom".
 * Navigate here from collection_hub so Tab Cá nhân stack is never touched.
 */

import React, { useEffect, useRef, useState } from "react";

import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import CollectionHeader from "@/components/collection/CollectionHeader";
import { getMyCollectionPosts } from "../services/collection_post.service";
import { COLLECTION, COLLECTION_STATUS } from "@/styles/collection.theme";
import {
  collectionFlowStatusLabel,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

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

  const cfg =
    COLLECTION_STATUS[key as keyof typeof COLLECTION_STATUS] ??
    COLLECTION_STATUS.WAITING_COLLECTOR;

  return (
    <View style={[styles.collectionBadge, { backgroundColor: cfg.bg }]}>
      <View style={[styles.dot, { backgroundColor: cfg.dot }]} />
      <Text style={[styles.collectionBadgeText, { color: cfg.color }]}>
        {label}
      </Text>
    </View>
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

// ─── Empty state ──────────────────────────────────────────────────────────────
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

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function MyCollectionHistoryScreen() {
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    const fetchPosts = async () => {
      try {
        const res = await getMyCollectionPosts();
        if (active) setPosts(res.data || []);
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
              <ApprovalBadge status={item.approval_status} />
              <CollectionBadge
                collectionStatus={item.collection_status}
                statusFallback={item.status}
              />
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
                iconColor={COLLECTION.greenMid}
                text={item.waste_type}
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
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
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
    backgroundColor: COLLECTION.surface,
    borderRadius: 22,
    marginBottom: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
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
    color: COLLECTION.text,
    marginBottom: 6,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    color: COLLECTION.muted,
    marginBottom: 2,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: COLLECTION.border,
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
    color: COLLECTION.muted,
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
