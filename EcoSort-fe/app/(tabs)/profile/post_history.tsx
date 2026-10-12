import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Dimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import { LinearGradient } from "expo-linear-gradient";

import { getMyCollectionPosts } from "../../../services/collection_post.service";
import {
  collectionFlowStatusLabel,
  normalizeCollectionFlowStatus,
} from "@/utils/collection-status";

const { width } = Dimensions.get("window");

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

        if (active) {
          setPosts(res.data || []);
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

  const renderApprovalStatus = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <View style={[styles.badge, styles.approved]}>
            <Text style={styles.badgeText}>Đã duyệt</Text>
          </View>
        );

      case "REJECTED":
        return (
          <View style={[styles.badge, styles.rejected]}>
            <Text style={styles.badgeText}>Từ chối</Text>
          </View>
        );

      default:
        return (
          <View style={[styles.badge, styles.pending]}>
            <Text style={styles.badgeText}>Chờ duyệt</Text>
          </View>
        );
    }
  };

  const renderCollectionStatus = (
    collectionStatus?: string,
    statusFallback?: string,
  ) => {
    const key = normalizeCollectionFlowStatus(
      collectionStatus || statusFallback,
    );
    const label = collectionFlowStatusLabel(collectionStatus || statusFallback);
    const style =
      key === "COLLECTING"
        ? styles.collectorText
        : key === "COMPLETED"
          ? styles.completedText
          : key === "CANCELLED"
            ? styles.cancelledText
            : styles.waitingText;
    return <Text style={style}>{label}</Text>;
  };

  const renderImages = (images: string[]) => {
    if (!images || images.length === 0) {
      return null;
    }

    return (
      <FlatList
        data={images}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => (
          <Image source={{ uri: item }} style={styles.multiImage} />
        )}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}

      <LinearGradient colors={["#10B981", "#059669"]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Lịch sử bài đăng</Text>

        <View style={{ width: 24 }} />
      </LinearGradient>

      {/* LIST */}

      <FlatList
        data={posts}
        keyExtractor={(item: any) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
        }}
        renderItem={({ item }: any) => {
          const images =
            item.images?.length > 0
              ? item.images
              : item.image_url
                ? [item.image_url]
                : [];

          return (
            <View style={styles.card}>
              {/* IMAGES */}

              {renderImages(images)}

              {/* CONTENT */}

              <View style={styles.content}>
                <View style={styles.topRow}>
                  {renderApprovalStatus(item.approval_status)}
                </View>

                <Text style={styles.title}>{item.title}</Text>

                {!!item.caption && (
                  <Text style={styles.caption}>{item.caption}</Text>
                )}

                <View style={styles.infoBox}>
                  <View style={styles.infoRow}>
                    <Ionicons name="leaf-outline" size={16} color="#10B981" />

                    <Text style={styles.infoText}>{item.waste_type}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color="#3B82F6"
                    />

                    <Text style={styles.infoText}>{item.address}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={16} color="#F59E0B" />

                    <Text style={styles.infoText}>
                      {item.contact_phone || "Không có"}
                    </Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color="#EF4444"
                    />

                    <Text style={styles.infoText}>
                      {new Date(item.created_at).toLocaleDateString("vi-VN")}
                    </Text>
                  </View>
                </View>

                {/* COLLECTION STATUS */}

                <View
                  style={{
                    marginTop: 14,
                  }}
                >
                  {renderCollectionStatus(item.collection_status, item.status)}
                </View>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FB",
  },

  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    marginBottom: 20,
    overflow: "hidden",

    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },

    elevation: 4,
  },

  multiImage: {
    width: width * 0.72,
    height: 220,
    marginRight: 10,
  },

  content: {
    padding: 16,
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginTop: 14,
  },

  caption: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: "#6B7280",
  },

  infoBox: {
    marginTop: 16,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  infoText: {
    marginLeft: 10,
    flex: 1,
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
  },

  badge: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },

  pending: {
    backgroundColor: "#FEF3C7",
  },

  approved: {
    backgroundColor: "#DCFCE7",
  },

  rejected: {
    backgroundColor: "#FEE2E2",
  },

  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  waitingText: {
    color: "#D97706",
    fontWeight: "700",
    fontSize: 14,
  },

  collectorText: {
    color: "#2563EB",
    fontWeight: "700",
    fontSize: 14,
  },

  completedText: {
    color: "#16A34A",
    fontWeight: "700",
    fontSize: 14,
  },

  cancelledText: {
    color: "#DC2626",
    fontWeight: "700",
    fontSize: 14,
  },
});
