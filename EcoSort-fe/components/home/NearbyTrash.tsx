import React from "react";

import { View, Text, TouchableOpacity, Image, ScrollView } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import styles from "@/styles/home.styles";
import { useProfileContext } from "@/contexts/profile-context";

interface Props {
  bins?: any[];
}

export default function NearbyTrash({ bins = [] }: Props) {
  const router = useRouter();
  const { profile } = useProfileContext();
  const isCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  return (
    <View style={styles.sectionContainer}>
      {/* HEADER */}
      <View style={styles.nearbyHeader}>
        <View>
          <Text style={styles.sectionTitleDark}>Bài đăng thu gom mới gần bạn</Text>

          <Text style={styles.sectionSubTitle}>
            Các bài đăng gần vị trí của bạn
          </Text>
        </View>

        <TouchableOpacity
          style={styles.seeAllBtn}
          onPress={() => {
            if (isCollector) {
              router.push("/collector_nearby");
            } else {
              router.push("/(tabs)/collection_post");
            }
          }}
        >
          <Text style={styles.seeAllText}>Xem tất cả</Text>
        </TouchableOpacity>
      </View>

      {/* EMPTY */}
      {bins.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="leaf-outline" size={42} color="#9CA3AF" />

          <Text style={styles.emptyText}>Chưa có bài đăng gần bạn</Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingRight: 20,
          }}
        >
          {bins.slice(0, 8).map((item, index) => {
            const image = item.images?.[0] || item.image_url;

            return (
              <TouchableOpacity
                key={index}
                activeOpacity={0.9}
                style={styles.trashCard}
                onPress={() =>
                  router.push({
                    pathname: "/collection_post/[id]",
                    params: { id: String(item.id) },
                  })
                }
              >
                {/* IMAGE */}
                <Image
                  source={{
                    uri: image,
                  }}
                  style={styles.trashImage}
                />

                {/* BADGE */}
                <View style={styles.typeBadge}>
                  <Text style={styles.typeBadgeText}>{item.waste_type}</Text>
                </View>

                {/* CONTENT */}
                <View style={styles.trashContent}>
                  <Text style={styles.trashTitle} numberOfLines={2}>
                    {item.title}
                  </Text>

                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={14} color="#6B7280" />

                    <Text style={styles.trashLocation} numberOfLines={1}>
                      {item.address}
                    </Text>
                  </View>

                  <View style={styles.footerRow}>
                    <View style={styles.distanceBadge}>
                      <Ionicons name="navigate" size={12} color="#2563EB" />

                      <Text style={styles.distanceText}>
                        {item.distance
                          ? `${Number(item.distance).toFixed(1)} km`
                          : "Gần bạn"}
                      </Text>
                    </View>

                    <TouchableOpacity style={styles.receiveButton}>
                      <Text style={styles.receiveButtonText}>Nhận</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
