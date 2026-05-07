import React, { useCallback } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import UserAvatar from "@/components/UserAvatar";
import { useProfileContext } from "@/contexts/profile-context";
import styles from "@/styles/home.styles";

const HeaderGreeting = () => {
  const router = useRouter();
  const { profile, unreadNotificationCount, refreshUnreadCount } =
    useProfileContext();

  useFocusEffect(
    useCallback(() => {
      refreshUnreadCount();
    }, [refreshUnreadCount]),
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Chào buổi sáng";
    if (hour < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  };

  const displayName = profile.fullName?.trim() || "bạn";

  const avatarUri = profile.avatarUrl?.trim() || "";

  return (
    <View style={styles.headerContainer}>
      <View style={styles.topBar}>
        <View style={styles.logoContainer}>
          <Ionicons name="leaf-outline" size={24} color="#0A704F" />
          <Text style={styles.logoText}>GreenLife</Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          style={{ position: "relative" }}
          activeOpacity={0.8}
        >
          <Ionicons name="notifications-outline" size={24} color="#0A704F" />

          {unreadNotificationCount > 0 && (
            <View
              style={{
                position: "absolute",
                right: -4,
                top: -4,
                minWidth: 18,
                height: 18,
                borderRadius: 9,
                backgroundColor: "#EF4444",
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 4,
              }}
            >
              <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
                {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.greetingRow}>
        <View style={styles.greetingTextContainer}>
          <Text style={styles.welcomeTitle}>
            {getGreeting()}, {displayName} 👋
          </Text>

          <Text style={styles.welcomeSubtitle}>
            Hôm nay bạn muốn làm gì để cứu Trái Đất?
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
          activeOpacity={0.8}
        >
          <UserAvatar
            uri={avatarUri}
            fallbackName={displayName}
            size={48}
            borderWidth={2}
            borderColor="#E4F5ED"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default HeaderGreeting;
