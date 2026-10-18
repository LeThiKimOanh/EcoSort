import React from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useProfileContext } from "@/contexts/profile-context";
import styles from "@/styles/home.styles";

/**
 * Ô "Khám phá trên bản đồ" ở Home.
 * - Người thu gom đã duyệt: mở bản đồ các yêu cầu thu gom quanh mình.
 * - Người dùng khác: hiện hướng dẫn (đăng bài hoặc đăng ký thu gom).
 * Không vẽ ghim giả; ghim thật nằm ở màn `collector_map`.
 */
export default function NearbyMapPreview() {
  const router = useRouter();
  const { profile } = useProfileContext();

  const isCollector = profile.role === "collector";
  const isApproved = isCollector && profile.collectorStatus === "approved";

  const handlePress = () => {
    if (isApproved) {
      router.push("/collector_map");
      return;
    }

    if (profile.collectorStatus === "pending") {
      Alert.alert(
        "Hồ sơ đang chờ duyệt",
        "Bản đồ yêu cầu sẽ mở khi admin duyệt tài khoản thu gom của bạn.",
      );
      return;
    }

    Alert.alert(
      "Bản đồ dành cho người thu gom",
      "Người thu gom đã được duyệt xem được vị trí các yêu cầu bán phế liệu quanh mình. Bạn có thể đăng bài thu gom và chọn vị trí lấy hàng trên bản đồ.",
      [
        { text: "Để sau", style: "cancel" },
        { text: "Đăng bài thu gom", onPress: () => router.push("/create_post") },
      ],
    );
  };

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
        onPress={handlePress}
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
            {isApproved ? "Xem yêu cầu thu gom quanh bạn" : "Khám phá bản đồ"}
          </Text>
          <Text style={styles.mapOverlayDescription}>
            {isApproved
              ? "Chạm để mở bản đồ và xem các điểm cần thu gom."
              : "Chạm để xem hướng dẫn sử dụng bản đồ."}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
