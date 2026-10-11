import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  FlatList,
  Linking,
  Pressable,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { getCollectionPostById } from "@/services/collection_post.service";
import { collectionFlowStatusLabel } from "@/utils/collection-status";

const { width } = Dimensions.get("window");

export default function PostDetailScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams();

  const [post, setPost] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  const loadPost = async () => {
    try {
      const postId = Array.isArray(id) ? id[0] : id;
      if (!postId) return;

      const data = await getCollectionPostById(String(postId));
      setPost(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const fetchPost = async () => {
      const postId = Array.isArray(id) ? id[0] : id;

      if (!postId) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await getCollectionPostById(String(postId));

        if (active) {
          setPost(data);
        }
      } catch (err) {
        console.error("LOAD POST ERROR:", err);

        if (active) {
          setPost(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchPost();

    return () => {
      active = false;
    };
  }, [id]);

  const openPhone = () => {
    if (!post?.contact_phone) return;

    Linking.openURL(`tel:${post.contact_phone}`);
  };

  const openMap = () => {
    if (!post?.latitude || !post?.longitude) return;

    const url = `https://www.google.com/maps/search/?api=1&query=${post.latitude},${post.longitude}`;

    Linking.openURL(url);
  };

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#16A34A" />
        </SafeAreaView>
      </>
    );
  }

  if (!post) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.loadingContainer}>
          <Pressable style={styles.backBtnPlain} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color="#059669" />
          </Pressable>
          <Text style={styles.emptyText}>Không tìm thấy bài đăng</Text>
        </SafeAreaView>
      </>
    );
  }

  const images =
    post.images?.length > 0
      ? post.images.filter(Boolean)
      : post.image_url
        ? [post.image_url]
        : [];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.container} edges={["top"]}>
        <LinearGradient colors={["#059669", "#10B981"]} style={styles.header}>
          <Pressable
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={10}
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Chi tiết bài đăng</Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {post.waste_type || "Yêu cầu thu gom"}
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </LinearGradient>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* IMAGES */}
          <FlatList
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${index}`}
            renderItem={({ item }) => (
              <Image
                source={{
                  uri: item,
                }}
                style={styles.postImage}
              />
            )}
          />

          {/* CONTENT */}
          <View style={styles.content}>
            {/* TYPE */}
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{post.waste_type}</Text>
            </View>

            {/* TITLE */}
            <Text style={styles.title}>{post.title}</Text>

            {/* CAPTION */}
            {post.caption ? (
              <Text style={styles.caption}>{post.caption}</Text>
            ) : null}

            {/* DESCRIPTION */}
            {post.description ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Mô tả</Text>

                <Text style={styles.description}>{post.description}</Text>
              </View>
            ) : null}

            {/* INFO */}
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="cube-outline" size={18} color="#16A34A" />

                <Text style={styles.infoText}>
                  Số lượng: {post.quantity_value} {post.quantity_unit}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={18} color="#2563EB" />

                <Text style={styles.infoText}>{post.address}</Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={18} color="#DC2626" />

                <Text style={styles.infoText}>
                  {post.contact_phone || "Không có"}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={18} color="#9333EA" />

                <Text style={styles.infoText}>
                  {new Date(post.created_at).toLocaleDateString()}
                </Text>
              </View>
            </View>

            {/* STATUS */}
            <View style={styles.statusContainer}>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>
                  {collectionFlowStatusLabel(
                    post.collection_status || post.status,
                  )}
                </Text>
              </View>
            </View>

            {/* ACTION BUTTONS */}
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.callButton} onPress={openPhone}>
                <Ionicons name="call" size={18} color="#fff" />

                <Text style={styles.buttonText}>Gọi điện</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.mapButton} onPress={openMap}>
                <Ionicons name="navigate" size={18} color="#fff" />

                <Text style={styles.buttonText}>Chỉ đường</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7FB",
  },

  backBtnPlain: {
    position: "absolute",
    top: 56,
    left: 16,
  },

  emptyText: {
    fontSize: 16,
    color: "#64748B",
    fontWeight: "600",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },

  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  headerCenter: {
    flex: 1,
    minWidth: 0,
  },

  headerSpacer: {
    width: 36,
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#fff",
  },

  headerSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.88)",
    marginTop: 1,
  },

  postImage: {
    width: width,
    height: 280,
    backgroundColor: "#E5E7EB",
  },

  content: {
    padding: 18,
  },

  typeBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 14,
  },

  typeText: {
    color: "#1D4ED8",
    fontWeight: "700",
    textTransform: "capitalize",
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 32,
  },

  caption: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 24,
    color: "#4B5563",
  },

  section: {
    marginTop: 22,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },

  description: {
    color: "#4B5563",
    lineHeight: 24,
    fontSize: 15,
  },

  infoBox: {
    marginTop: 24,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    gap: 16,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  infoText: {
    marginLeft: 12,
    flex: 1,
    color: "#374151",
    lineHeight: 22,
    fontSize: 15,
  },

  statusContainer: {
    marginTop: 22,
    flexDirection: "row",
  },

  statusBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },

  statusText: {
    color: "#15803D",
    fontWeight: "700",
  },

  buttonRow: {
    flexDirection: "row",
    marginTop: 26,
    gap: 14,
    marginBottom: 50,
  },

  callButton: {
    flex: 1,
    backgroundColor: "#16A34A",
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },

  mapButton: {
    flex: 1,
    backgroundColor: "#2563EB",
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
