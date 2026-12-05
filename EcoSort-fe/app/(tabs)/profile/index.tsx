import { useCallback, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "expo-router/js-tabs";
import { useFocusEffect } from "expo-router/react-navigation";
import { useRouter } from "expo-router";
import {
  ACTIVITY_BY_ROLE,
  MENU_BY_ROLE,
  STATS_BY_ROLE,
} from "@/constants/profile.mock";
import { getCollectorSummary } from "@/services/collection_post.service";
import UserAvatar from "@/components/UserAvatar";
import { useProfileContext } from "@/contexts/profile-context";
import { removeToken } from "@/utils/storage";
import { getMyStats } from "@/services/profile.service";
import { ScoreStars } from "@/components/collection/ServiceStars";
import { formatServiceScore } from "@/utils/service-score";
import { COLLECTION } from "@/styles/collection.theme";

export default function ProfileScreen() {
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [stats, setStats] = useState([
    {
      key: "ai-scans",
      label: "Lần phân loại AI",
      value: "0",
    },

    {
      key: "green-score",
      label: "Điểm xanh",
      value: "0",
    },

    {
      key: "pickup-posts",
      label: "Bài đăng thu gom",
      value: "0",
    },
  ]);

  const [collectorSummary, setCollectorSummary] = useState<{
    totalAssigned: number;
    totalCompleted: number;
    ratingCount: number;
    ratingAverage?: number | null;
  } | null>(null);
  const {
    profile,
    isDarkMode,
    isLoading,
    setIsDarkMode,
    refreshProfile,
    unreadNotificationCount,
    refreshUnreadCount,
  } = useProfileContext();
  const loadStats = async () => {
    try {
      const res = await getMyStats();

      console.log("STATS:", res);

      const data = res?.data || res;

      setStats([
        {
          key: "ai-scans",
          label: "Lần phân loại AI",
          value: String(data.ai_scans || 0),
        },

        {
          key: "green-score",
          label: "Điểm xanh",
          value: String(data.green_score || 0),
        },

        {
          key: "pickup-posts",
          label: "Bài đăng thu gom",
          value: String(data.pickup_posts || 0),
        },
      ]);
    } catch (err) {
      console.log(err);
    }
  };
  useFocusEffect(
    useCallback(() => {
      refreshUnreadCount();
    }, [refreshUnreadCount]),
  );

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, []),
  );
  useFocusEffect(
    useCallback(() => {
      const loadCollector = async () => {
        try {
          if (
            profile.role === "collector" &&
            profile.collectorStatus === "approved"
          ) {
            const res = await getCollectorSummary();

            setCollectorSummary(res?.data || null);
          }
        } catch (err) {
          console.log(err);

          setCollectorSummary(null);
        }
      };

      loadCollector();
    }, [profile.role, profile.collectorStatus]),
  );

  const role = profile.role;
  const menuItems = MENU_BY_ROLE[role];

  const displayStats =
    role === "collector" && collectorSummary
      ? [
          {
            key: "received",
            label: "Yêu cầu đã nhận",
            value: String(collectorSummary.totalAssigned ?? 0),
          },
          {
            key: "completed",
            label: "Hoàn tất",
            value: String(collectorSummary.totalCompleted ?? 0),
          },
          {
            key: "rating",
            label: "",
            value: Number(collectorSummary.ratingCount)
              ? formatServiceScore(
                  collectorSummary.ratingAverage,
                  collectorSummary.ratingCount,
                )
              : "—",
            average: collectorSummary.ratingAverage,
            count: collectorSummary.ratingCount ?? 0,
          },
        ]
      : stats;

  const activities = ACTIVITY_BY_ROLE[role];

  const statusLabel = useMemo(() => {
    if (profile.collectorStatus === "approved") return "Đã duyệt thu gom";
    if (profile.collectorStatus === "pending") return "Chờ duyệt thu gom";
    if (profile.collectorStatus === "rejected") return "Từ chối thu gom";
    return "Tài khoản người dân";
  }, [profile.collectorStatus]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Image
          source={require("@/assets/images/logo-ecosort.jpg")}
          style={styles.brandMark}
        />
        <View style={styles.headerCopy}>
          <Text style={styles.headerKicker}>EcoSort</Text>
          <Text style={styles.headerTitle}>Cá nhân</Text>
        </View>
        <Pressable
          onPress={() => router.push("/(tabs)/profile/edit")}
          style={styles.backButton}
          accessibilityLabel="Chỉnh sửa hồ sơ"
        >
          <Ionicons name="create-outline" size={18} color={COLLECTION.green} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarHeight + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.profileCard}
          activeOpacity={0.85}
          onPress={() => router.push("/(tabs)/profile/details")}
        >
          <UserAvatar
            uri={profile.avatarUrl}
            fallbackName={profile.fullName}
            size={56}
            style={{ marginRight: 12 }}
          />
          <View style={styles.profileTextWrap}>
            <Text style={styles.fullName}>{profile.fullName}</Text>
            <Text style={styles.email}>{profile.email}</Text>
            <View style={styles.statusChip}>
              <Ionicons name="sparkles-outline" size={12} color="#0A704F" />
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </View>
          <Pressable
            style={styles.settingsButton}
            onPress={() => router.push("/(tabs)/profile/edit")}
          >
            <Ionicons name="settings-outline" size={18} color="#fff" />
          </Pressable>
        </TouchableOpacity>

        <View style={styles.statsCard}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Tổng quan xanh</Text>
            <Ionicons name="leaf-outline" size={18} color="#16A34A" />
          </View>
          <View style={styles.statsRow}>
            {displayStats.map((stat) => (
              <View key={stat.key} style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                {"count" in stat ? (
                  <View style={styles.statStars}>
                    <ScoreStars
                      average={stat.average}
                      count={stat.count}
                      size={12}
                    />
                  </View>
                ) : (
                  <Text style={styles.statLabel}>{stat.label}</Text>
                )}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.activitiesCard}>
          <Text style={styles.cardTitle}>Theo đề tài của bạn</Text>
          {activities.map((activity) => (
            <TouchableOpacity
              key={activity.key}
              style={styles.activityRow}
              activeOpacity={0.85}
              onPress={() => {
                if (activity.key === "scan-history") {
                  router.push("/scan_result_history");
                }
              }}
            >
              <View style={styles.activityIcon}>
                <Ionicons
                  name={activity.icon as keyof typeof Ionicons.glyphMap}
                  size={18}
                  color="#0A704F"
                />
              </View>
              <View style={styles.activityTextWrap}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activitySubtitle}>{activity.subtitle}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Tài khoản</Text>
        <View style={styles.menuCard}>
          {menuItems.map((item, index) => {
            const isLogout = item.action === "logout";
            const isToggle = item.action === "toggle";
            const isNotification = item.key === "notification";
            const notifyHighlight =
              isNotification && unreadNotificationCount > 0;

            return (
              <Pressable
                key={item.key}
                style={[
                  styles.menuRow,
                  index < menuItems.length - 1 && styles.menuRowDivider,
                  isLogout && styles.menuRowLogout,
                  notifyHighlight && styles.menuRowNotify,
                ]}
                onPress={() => {
                  if (isToggle) return;

                  if (item.key === "edit") {
                    router.push("/(tabs)/profile/edit");
                    return;
                  }

                  if (item.key === "notification") {
                    router.push("/notifications");
                    return;
                  }

                  if (item.key === "collector-subscription") {
                    router.push("/collector-subscription");
                    return;
                  }

                  if (item.key === "support") {
                    router.push("/support_hotline");
                    return;
                  }

                  if (isLogout) {
                    setIsLogoutModalOpen(true);
                  }
                }}
              >
                <View style={styles.menuLeft}>
                  <View
                    style={[
                      styles.menuIconWrap,
                      isLogout && styles.menuIconWrapLogout,
                      notifyHighlight && styles.menuIconWrapNotify,
                    ]}
                  >
                    {isNotification ? (
                      <View style={styles.menuBellWrap}>
                        <Ionicons
                          name={item.icon as keyof typeof Ionicons.glyphMap}
                          size={18}
                          color={notifyHighlight ? "#0A704F" : "#111827"}
                        />
                        {unreadNotificationCount > 0 ? (
                          <View style={styles.menuNotifyBadge}>
                            <Text style={styles.menuNotifyBadgeText}>
                              {unreadNotificationCount > 99
                                ? "99+"
                                : unreadNotificationCount}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ) : (
                      <Ionicons
                        name={item.icon as keyof typeof Ionicons.glyphMap}
                        size={18}
                        color={isLogout ? "#E05268" : "#111827"}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.menuText,
                      isLogout && styles.menuTextLogout,
                      notifyHighlight && styles.menuTextNotify,
                    ]}
                  >
                    {item.label}
                  </Text>
                </View>

                {isToggle ? (
                  <Switch
                    value={isDarkMode}
                    onValueChange={setIsDarkMode}
                    trackColor={{ false: "#E5E7EB", true: "#A7F3D0" }}
                    thumbColor={isDarkMode ? "#16A34A" : "#FFFFFF"}
                  />
                ) : (
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={isLogout ? "#E05268" : "#111827"}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingChip}>
            <Text style={styles.loadingText}>Đang đồng bộ dữ liệu...</Text>
          </View>
        </View>
      )}

      <Modal transparent visible={isLogoutModalOpen} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Pressable
              style={styles.closeButton}
              onPress={() => setIsLogoutModalOpen(false)}
            >
              <Ionicons name="close" size={20} color="#111827" />
            </Pressable>

            <Text style={styles.modalTitle}>Đăng xuất?</Text>
            <Text style={styles.modalSubtitle}>
              Bạn có chắc muốn đăng xuất khỏi ứng dụng?
            </Text>
            <View style={styles.modalButtonRow}>
              <Pressable
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsLogoutModalOpen(false)}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.exitButton]}
                onPress={async () => {
                  setIsLogoutModalOpen(false);
                  await removeToken();
                  await refreshProfile();
                  router.replace("/(auth)/login");
                }}
              >
                <Text style={styles.exitButtonText}>Đăng xuất</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  headerCopy: { flex: 1 },
  headerKicker: {
    color: COLLECTION.greenMid,
    fontSize: 12,
    fontWeight: "800",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    backgroundColor: "#FFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 16,
    ...COLLECTION.shadow,
  },
  profileTextWrap: {
    flex: 1,
  },
  fullName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  email: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 3,
  },
  statusChip: {
    marginTop: 8,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    columnGap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#E8F8EF",
  },
  statusText: {
    color: "#0A704F",
    fontSize: 11,
    fontWeight: "600",
  },
  settingsButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    marginTop: 6,
    marginBottom: 10,
    marginLeft: 2,
  },
  statsCard: {
    backgroundColor: "#FFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 16,
    marginBottom: 14,
    ...COLLECTION.shadow,
  },
  cardTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    backgroundColor: COLLECTION.greenPale,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0A704F",
  },
  statStars: { marginTop: 6 },
  statLabel: {
    marginTop: 4,
    fontSize: 11,
    color: "#6B7280",
    textAlign: "center",
  },
  activitiesCard: {
    backgroundColor: "#FFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 16,
    marginBottom: 16,
    ...COLLECTION.shadow,
  },
  activityRow: {
    flexDirection: "row",
    columnGap: 10,
    marginTop: 10,
  },
  activityIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#E8F8EF",
    alignItems: "center",
    justifyContent: "center",
  },
  activityTextWrap: {
    flex: 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
    paddingBottom: 10,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  activitySubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 18,
  },
  menuCard: {
    backgroundColor: "#FFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    overflow: "hidden",
    ...COLLECTION.shadow,
  },
  menuRow: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
  },
  menuRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLLECTION.borderLight,
  },
  menuRowLogout: {
    borderColor: "#F9BAC8",
  },
  menuRowNotify: {
    borderColor: "#22C55E",
    borderWidth: 1.5,
    backgroundColor: "#ECFDF5",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 10,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  menuIconWrapLogout: {
    borderColor: "#F9BAC8",
  },
  menuIconWrapNotify: {
    borderColor: "#86EFAC",
    backgroundColor: "#D1FAE5",
    overflow: "visible",
  },
  menuBellWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    width: 22,
    height: 22,
  },
  menuNotifyBadge: {
    position: "absolute",
    right: -10,
    top: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  menuNotifyBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  menuText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  menuTextLogout: {
    color: "#E05268",
  },
  menuTextNotify: {
    color: "#0F172A",
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(17, 24, 39, 0.45)",
    paddingHorizontal: 10,
    paddingBottom: 12,
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 20,
  },
  closeButton: {
    alignSelf: "flex-end",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 10,
    color: "#111827",
  },
  modalSubtitle: {
    marginTop: 8,
    textAlign: "center",
    color: "#6B7280",
    fontSize: 14,
    marginBottom: 16,
  },
  modalButtonRow: {
    flexDirection: "row",
    columnGap: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 999,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#fff",
  },
  cancelButtonText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "600",
  },
  exitButton: {
    backgroundColor: "#22C55E",
  },
  exitButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(17, 24, 39, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingChip: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  loadingText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
});
