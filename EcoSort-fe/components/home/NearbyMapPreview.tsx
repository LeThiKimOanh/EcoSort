import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useProfileContext } from "@/contexts/profile-context";
import styles from "@/styles/home.styles";

/**
 * Ô "Khám phá trên bản đồ" ở Home. Chạm để mở màn bản đồ `explore_map`, hiển thị theo vai trò:
 * - Người thu gom đã duyệt: yêu cầu thu gom của người dân quanh mình.
 * - Người dân / người dùng khác: điểm thu gom cố định (điểm thu mua phế liệu, trạm tái chế...).
 * Không vẽ ghim giả; ghim thật nằm ở màn bản đồ.
 */
export default function NearbyMapPreview() {
  const router = useRouter();
  const { profile } = useProfileContext();

  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View>
          <Text style={styles.sectionEyebrow}>ĐIỂM THU GOM</Text>
          <Text style={styles.sectionTitle}>Khám phá trên bản đồ</Text>
        </View>
        <Ionicons name="map-outline" size={24} color="#71956D" />
      </View>
      <Pressable
        onPress={() => router.push("/explore_map")}
        style={({ pressed }) => [
          styles.mapPlaceholder,
          pressed && { opacity: 0.9 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Mở bản đồ khám phá"
      >
        <View style={[styles.mapRoad, styles.mapRoadOne]} />
        <View style={[styles.mapRoad, styles.mapRoadTwo]} />
        <View style={[styles.mapRoad, styles.mapRoadThree]} />
        <View style={[styles.mapBlock, styles.mapBlockOne]} />
        <View style={[styles.mapBlock, styles.mapBlockTwo]} />
        <View style={[styles.mapBlock, styles.mapBlockThree]} />
        <View style={[styles.mapBlock, styles.mapBlockFour]} />
        <View style={styles.mapCenterMarker}>
          <Ionicons name="location" size={24} color="#FFFFFF" />
        </View>
        <View style={styles.mapOverlay}>
          <Ionicons name="map-outline" size={18} color="#426B4C" />
          <Text style={styles.mapOverlayTitle}>
            {isApprovedCollector
              ? "Xem yêu cầu thu gom quanh bạn"
              : "Tìm điểm thu gom gần bạn"}
          </Text>
          <Text style={styles.mapOverlayDescription}>
            {isApprovedCollector
              ? "Chạm để mở bản đồ và xem các điểm cần thu gom."
              : "Chạm để xem điểm thu mua phế liệu, trạm tái chế quanh bạn."}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
