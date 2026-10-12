import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

type Props = {
  stats?: { scans?: number; posts?: number; points?: number } | null;
};

export default function UserStats({ stats }: Props) {
  if (!stats) return null;
  const values = [
    {
      key: "scans",
      label: "Lượt phân loại",
      value: stats.scans,
      icon: "scan-outline" as const,
    },
    {
      key: "posts",
      label: "Bài đăng",
      value: stats.posts,
      icon: "albums-outline" as const,
    },
    {
      key: "points",
      label: "Điểm xanh",
      value: stats.points,
      icon: "leaf-outline" as const,
    },
  ];
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.statsCard}>
        <View style={styles.statsHeadingRow}>
          <View>
            <Text style={styles.sectionEyebrow}>HÀNH TRÌNH CỦA BẠN</Text>
            <Text style={styles.statsTitle}>Dấu chân xanh</Text>
          </View>
          <View style={styles.statsBadge}>
            <Ionicons name="trending-up-outline" size={15} color="#34724A" />
            <Text style={styles.statsBadgeText}>Của bạn</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          {values.map((item, index) => (
            <React.Fragment key={item.key}>
              {index > 0 && <View style={styles.statDivider} />}
              <View style={styles.statItem}>
                <View style={styles.statIcon}>
                  <Ionicons name={item.icon} size={17} color="#34724A" />
                </View>
                <Text style={styles.statNumber}>
                  {typeof item.value === "number"
                    ? item.value.toLocaleString("vi-VN")
                    : "—"}
                </Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>
      </View>
    </View>
  );
}
