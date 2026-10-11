import React, { useCallback } from "react";

import { View, Text, TouchableOpacity } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import { useFocusEffect } from "expo-router/react-navigation";

import UserAvatar from "@/components/UserAvatar";

import { useProfileContext } from "@/contexts/profile-context";

import styles from "@/styles/home.styles";

interface Props {
  user?: {
    fullName?: string;

    avatar?: string;
  };
}

export default function HeaderGreeting({ user }: Props) {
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

  const displayName = user?.fullName || profile.fullName || "bạn";

  const avatarUri =
    profile.avatarUrl?.trim() || "https://i.pravatar.cc/150?u=ecosort";

  return (
    <View style={styles.headerContainer}>
      {/* BACKGROUND DECOR */}
      <View
        style={{
          position: "absolute",

          right: -40,

          top: -30,

          width: 180,

          height: 180,

          borderRadius: 999,

          backgroundColor: "rgba(10,112,79,0.08)",
        }}
      />

      <View
        style={{
          position: "absolute",

          left: -50,

          bottom: -60,

          width: 160,

          height: 160,

          borderRadius: 999,

          backgroundColor: "rgba(10,112,79,0.05)",
        }}
      />

      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View style={styles.logoContainer}>
          <Ionicons name="leaf-outline" size={24} color="#0A704F" />

          <Text style={styles.logoText}>GreenLife</Text>
        </View>

        {/* NOTIFICATION */}
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          style={{
            position: "relative",
          }}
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
              <Text
                style={{
                  color: "#fff",

                  fontSize: 10,

                  fontWeight: "700",
                }}
              >
                {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      <View style={styles.greetingRow}>
        {/* LEFT */}
        <View style={styles.greetingTextContainer}>
          <Text style={styles.welcomeTitle}>
            {getGreeting()}, {displayName} 👋
          </Text>

          <Text style={styles.welcomeSubtitle}>
            Hôm nay bạn muốn làm gì để cứu Trái Đất?
          </Text>

          {/* BADGE */}
          <View
            style={{
              marginTop: 18,

              backgroundColor: "#E4F5ED",

              alignSelf: "flex-start",

              paddingHorizontal: 14,

              paddingVertical: 8,

              borderRadius: 999,
            }}
          >
            <Text
              style={{
                color: "#0A704F",

                fontWeight: "700",

                fontSize: 12,
              }}
            >
              🌱 Eco Warrior
            </Text>
          </View>
        </View>

        {/* RIGHT IMAGE */}
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
          activeOpacity={0.8}
          style={{
            position: "relative",
          }}
        >
          {/* GLOW */}
          <View
            style={{
              position: "absolute",

              width: 72,

              height: 72,

              borderRadius: 999,

              backgroundColor: "rgba(10,112,79,0.15)",

              top: -6,

              left: -6,
            }}
          />

          <UserAvatar
            uri={avatarUri}
            fallbackName={displayName}
            size={64}
            borderWidth={3}
            borderColor="#fff"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
