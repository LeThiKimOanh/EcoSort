import React from "react";
import { View, Text } from "react-native";
import styles from "@/styles/home.styles";

const UserStats = () => (
  <View style={styles.sectionContainer}>
    <View style={styles.statsContainer}>
      <Text style={styles.sectionTitleSmall}>THỐNG KÊ CỦA BẠN</Text>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>PHÂN LOẠI</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: "#0A704F" }]}>5kg</Text>
          <Text style={styles.statLabel}>RÁC TÁI CHẾ</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: "#0A704F" }]}>250</Text>
          <Text style={styles.statLabel}>ĐIỂM</Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: "75%" }]} />
        </View>

        <View style={styles.progressTextRow}>
          <Text style={styles.progressText}>Tiến trình nhận quà tuần này</Text>
          <Text style={styles.progressTextDark}>75%</Text>
        </View>
      </View>
    </View>
  </View>
);

export default UserStats;
