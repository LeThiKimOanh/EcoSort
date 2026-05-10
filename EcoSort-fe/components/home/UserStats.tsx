import React from "react";

import { View, Text } from "react-native";

import styles from "@/styles/home.styles";

interface Props {
  stats?: any;
}

export default function UserStats({ stats }: Props) {
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitleSmall}>THỐNG KÊ CỦA BẠN</Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats?.scans || 0}</Text>

            <Text style={styles.statLabel}>PHÂN LOẠI</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text
              style={[
                styles.statNumber,
                {
                  color: "#0A704F",
                },
              ]}
            >
              {stats?.posts || 0}
            </Text>

            <Text style={styles.statLabel}>BÀI ĐĂNG</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text
              style={[
                styles.statNumber,
                {
                  color: "#0A704F",
                },
              ]}
            >
              {stats?.points || 0}
            </Text>

            <Text style={styles.statLabel}>ĐIỂM</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
