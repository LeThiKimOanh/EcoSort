import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import {
  getMyRevokeStatus,
  REVOKE_LOCK_MESSAGE,
} from "@/services/collector.service";
import { getMyStats } from "@/services/profile.service";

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
            label: "Đánh giá",
            value: String(collectorSummary.ratingCount ?? 0),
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

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerSpace} />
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
                <Text style={styles.statLabel}>{stat.label}</Text>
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
                  return;
                }
                if (activity.key === "collector-request") {
                  router.push("/collector-register");
                  return;
                }
                if (activity.key === "collector-requests") {
                  router.push("/collector_nearby");
                  return;
                }
                if (activity.key === "collector-revoke") {
                  void (async () => {
                    try {
                      const status = await getMyRevokeStatus();
                      if (status.lock?.isLocked) {
                        Alert.alert(
                          "Tạm khóa gửi yêu cầu",
                          status.lock.message || REVOKE_LOCK_MESSAGE,
                        );
                        return;
                      }
                    } catch {
                      /* vẫn cho vào màn nếu không kiểm tra được */
                    }
                    router.push("/collector_revoke_request");
                  })();
                  return;
                }
                if (activity.key === "collector-transactions") {
                  router.push("/user_accept");
                  return;
                }
                if (activity.key === "pickup-my-posts") {
                  router.push("/my_pickup_posts");
                }
                if (activity.key === "post-history") {
                  router.push("/(tabs)/profile/post_history");
                  return;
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
        {menuItems.map((item) => {
          const isLogout = item.action === "logout";
          const isToggle = item.action === "toggle";
          const isNotification = item.key === "notification";
          const notifyHighlight = isNotification && unreadNotificationCount > 0;

          return (
            <Pressable
              key={item.key}
              style={[
                styles.menuRow,
                isLogout && styles.menuRowLogout,
                notifyHighlight && styles.menuRowNotify,
              ]}
              onPress={() => {
                if (isToggle) return;

                if (item.key === "post-history") {
                  router.push("/(tabs)/profile/post_history");
                  return;
                }

                if (item.key === "scan-history") {
                  router.push("/scan_result_history");
                  return;
                }

                if (item.key === "edit") {
                  router.push("/(tabs)/profile/edit");
                  return;
                }

                if (item.key === "notification") {
                  router.push("/notifications");
                  return;
                }

                if (item.key === "pickup") {
                  router.push("/user_accept");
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
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
  },
  headerSpace: {
    width: 36,
    height: 36,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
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
    fontWeight: "600",
    color: "#202938",
    marginTop: 2,
    marginBottom: 8,
  },
  statsCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    marginBottom: 12,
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
    justifyContent: "space-between",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0A704F",
  },
  statLabel: {
    marginTop: 4,
    fontSize: 11,
    color: "#6B7280",
    textAlign: "center",
  },
  activitiesCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    marginBottom: 12,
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
  menuRow: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F9FAFB",
    marginBottom: 10,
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
    ...StyleSheet.absoluteFillObject,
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
