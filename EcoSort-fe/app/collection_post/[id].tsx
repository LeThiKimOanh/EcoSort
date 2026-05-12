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
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { useLocalSearchParams, useRouter } from "expo-router";

import { getCollectionPostById } from "@/services/collection_post.service";
import { collectionFlowStatusLabel } from "@/utils/collection-status";

const { width } = Dimensions.get("window");

export default function PostDetailScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams();

  const [post, setPost] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPost();
  }, []);

  const loadPost = async () => {
    try {
      const res = await getCollectionPostById(String(id));

      setPost(res.data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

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
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#16A34A" />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text>Không tìm thấy bài đăng</Text>
      </SafeAreaView>
    );
  }

  const images = post.images?.length > 0 ? post.images : [post.image_url];

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color="#111" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Chi tiết bài đăng</Text>

        <View style={{ width: 26 }} />
      </View>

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
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: "#fff",
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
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
