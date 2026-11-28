import React, { useCallback } from "react";
import { Image, Text, TouchableOpacity, View, ImageBackground } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import UserAvatar from "@/components/UserAvatar";
import { useProfileContext } from "@/contexts/profile-context";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";
import styles from "@/styles/home.styles";

type Props = { user?: { fullName?: string; avatar?: string | null } };

export default function HeaderGreeting({ user }: Props) {
  const router = useRouter();
  const {
    profile,
    remoteLoaded,
    unreadNotificationCount,
    refreshUnreadCount,
  } = useProfileContext();

  useFocusEffect(
    useCallback(() => {
      void refreshUnreadCount();
    }, [refreshUnreadCount]),
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "Chào buổi sáng"
      : hour < 18
        ? "Chào buổi chiều"
        : "Chào buổi tối";
  const displayName = user?.fullName || profile.fullName || "bạn";
  const rawAvatar = remoteLoaded
    ? profile.avatarUrl
    : user?.avatar || profile.avatarUrl;
  const avatarUri = rawAvatar
    ? resolveAvatarDisplayUrl(rawAvatar)
    : undefined;

  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerDecorCircle} />
      <View style={styles.headerTopRow}>
        <View style={styles.logoContainer}>
          <Image
            source={require("@/assets/images/logo-ecosort.jpg")}
            style={styles.logoMark}
          />
          <View>
            <Text style={styles.logoText}>EcoSort</Text>
            <Text style={styles.logoCaption}>
              Phân loại thông minh Vì một Việt Nam xanh
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.notificationButton}
          onPress={() => router.push("/notifications")}
          activeOpacity={0.8}
          accessibilityLabel="Thông báo"
        >
          <Ionicons name="notifications-outline" size={22} color="#214F38" />
          {unreadNotificationCount > 0 && (
            <View style={styles.notificationDot}>
              <Text style={styles.notificationCount}>
                {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.greetingRow}>
        <View style={styles.greetingTextContainer}>
          <Text style={styles.greetingEyebrow}>CÙNG NHAU SỐNG XANH</Text>
          <Text style={styles.welcomeTitle}>{greeting},</Text>
          <Text style={styles.welcomeName} numberOfLines={1}>
            {displayName} 👋
          </Text>
          <Text style={styles.welcomeSubtitle}>
            Món đồ cũ hôm nay có thể trở thành tài nguyên ngày mai.
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
          activeOpacity={0.8}
          style={styles.avatarWrap}
        >
          <UserAvatar
            uri={avatarUri}
            fallbackName={displayName}
            size={58}
            borderWidth={2}
            borderColor="#FFFFFF"
          />
          <View style={styles.avatarLeaf}>
            <Ionicons name="leaf" size={12} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>
      <View style={styles.headerBottomDecoration}>
        <Ionicons name="leaf-outline" size={18} color="#DCE8D5" />
        <Text style={styles.headerDecorationText}>
          Phân loại đúng · Trao giá trị mới
        </Text>
      </View>
    </View>
  );
}
