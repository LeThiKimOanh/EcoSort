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

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      const res = await getMyCollectionPosts();

      setPosts(res.data || []);
    } catch (err) {
      console.log(err);
    }
  };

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
      <LinearGradient colors={["#0A704F", "#10B981"]} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Lịch sử bài đăng</Text>
          <Text style={styles.headerSubtitle}>
            Theo dõi các bài đăng thu gom
          </Text>
        </View>

        <View style={styles.backBtnPlaceholder} />
      </LinearGradient>

      <FlatList
        data={posts}
        keyExtractor={(item: any) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }: any) => {
          const images =
            item.images?.length > 0
              ? item.images
              : item.image_url
                ? [item.image_url]
                : [];

          return (
            <View style={styles.card}>
              {renderImages(images)}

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
                    <View style={[styles.infoIcon, styles.greenIcon]}>
                      <Ionicons name="leaf-outline" size={15} color="#0A704F" />
                    </View>
                    <Text style={styles.infoText}>{item.waste_type}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={[styles.infoIcon, styles.blueIcon]}>
                      <Ionicons
                        name="location-outline"
                        size={15}
                        color="#2563EB"
                      />
                    </View>
                    <Text style={styles.infoText}>{item.address}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={[styles.infoIcon, styles.orangeIcon]}>
                      <Ionicons name="call-outline" size={15} color="#D97706" />
                    </View>
                    <Text style={styles.infoText}>
                      {item.contact_phone || "Không có"}
                    </Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={[styles.infoIcon, styles.redIcon]}>
                      <Ionicons
                        name="calendar-outline"
                        size={15}
                        color="#DC2626"
                      />
                    </View>
                    <Text style={styles.infoText}>
                      {new Date(item.created_at).toLocaleDateString("vi-VN")}
                    </Text>
                  </View>
                </View>

                <View style={styles.statusBox}>
                  <Text style={styles.statusLabel}>Trạng thái thu gom</Text>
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
    backgroundColor: "#F8FAFC",
  },

  header: {
    height: 82,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 10,
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  backBtnPlaceholder: {
    width: 40,
    height: 40,
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },

  headerSubtitle: {
    marginTop: 3,
    color: "#DCFCE7",
    fontSize: 12,
    fontWeight: "500",
  },

  listContent: {
    padding: 18,
    paddingBottom: 120,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    marginBottom: 18,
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

  multiImage: {
    width: width * 0.74,
    height: 220,
    marginRight: 10,
    backgroundColor: "#E2E8F0",
  },

  content: {
    padding: 16,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 14,
    lineHeight: 24,
  },

  caption: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#64748B",
    fontWeight: "500",
  },

  infoBox: {
    marginTop: 16,
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    padding: 13,
    gap: 11,
    borderWidth: 1,
    borderColor: "#EEF2F7",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  greenIcon: {
    backgroundColor: "#DCFCE7",
  },

  blueIcon: {
    backgroundColor: "#DBEAFE",
  },

  orangeIcon: {
    backgroundColor: "#FEF3C7",
  },

  redIcon: {
    backgroundColor: "#FEE2E2",
  },

  infoText: {
    flex: 1,
    fontSize: 14,
    color: "#334155",
    lineHeight: 20,
    fontWeight: "600",
  },

  statusBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },

  statusLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "700",
    marginBottom: 4,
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
    fontWeight: "800",
    color: "#0F172A",
  },

  waitingText: {
    color: "#D97706",
    fontWeight: "800",
    fontSize: 14,
  },

  collectorText: {
    color: "#2563EB",
    fontWeight: "800",
    fontSize: 14,
  },

  completedText: {
    color: "#16A34A",
    fontWeight: "800",
    fontSize: 14,
  },

  cancelledText: {
    color: "#DC2626",
    fontWeight: "800",
    fontSize: 14,
  },
});
