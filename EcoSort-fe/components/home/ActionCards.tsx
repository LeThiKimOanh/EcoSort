import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import styles from "@/styles/home.styles";

export default function ActionCards() {
  const router = useRouter();
  const actions = [
    {
      title: "Quét bằng AI",
      subtitle: "Nhận diện rác",
      icon: "scan-outline" as const,
      tone: "green",
      onPress: () => router.push("/camera"),
    },
    {
      title: "Tạo yêu cầu",
      subtitle: "Hẹn lịch thu gom",
      icon: "add-circle-outline" as const,
      tone: "cream",
      onPress: () => router.push("/create_post"),
    },
    {
      title: "Bài đăng",
      subtitle: "Khám phá quanh bạn",
      icon: "newspaper-outline" as const,
      tone: "sage",
      onPress: () => router.push("/(tabs)/collection_post"),
    },
    {
      title: "Tìm người gom",
      subtitle: "Xem đơn gần đây",
      icon: "location-outline" as const,
      tone: "sand",
      onPress: () => router.push("/collector_nearby"),
    },
  ];

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View>
          <Text style={styles.sectionEyebrow}>BẮT ĐẦU TỪ ĐÂU?</Text>
          <Text style={styles.sectionTitle}>Bạn muốn làm gì?</Text>
        </View>
        <MaterialCommunityIcons name="sprout" size={26} color="#2a7b39" />
      </View>
      <View style={styles.actionGrid}>
        {actions.map((action) => {
          const toneStyle =
            action.tone === "green"
              ? styles.action_green
              : action.tone === "cream"
                ? styles.action_cream
                : action.tone === "sage"
                  ? styles.action_sage
                  : styles.action_sand;
          return (
            <TouchableOpacity
              key={action.title}
              style={[styles.actionCard, toneStyle]}
              onPress={action.onPress}
              activeOpacity={0.86}
              accessibilityRole="button"
            >
              <View style={styles.actionIconCircle}>
                <Ionicons name={action.icon} size={23} color="#28583D" />
              </View>
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
              <View style={styles.actionArrow}>
                <Ionicons name="arrow-up-outline" size={14} color="#d19b1c" />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
