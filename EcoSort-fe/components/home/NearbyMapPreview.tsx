import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

/** Decorative map placeholder, intentionally contains no invented map pins or coordinates. */
export default function NearbyMapPreview() {
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View>
          <Text style={styles.sectionEyebrow}>ĐIỂM THU GOM</Text>
          <Text style={styles.sectionTitle}>Khám phá trên bản đồ</Text>
        </View>
        <Ionicons name="map-outline" size={24} color="#71956D" />
      </View>
      <View style={styles.mapPlaceholder}>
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
          <Text style={styles.mapOverlayTitle}>Bản đồ đang chờ dữ liệu</Text>
          <Text style={styles.mapOverlayDescription}>
            Chưa có danh sách điểm thu gom để hiển thị ghim.
          </Text>
        </View>
      </View>
    </View>
  );
}
