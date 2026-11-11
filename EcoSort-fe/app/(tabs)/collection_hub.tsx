import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useBottomTabBarHeight } from "expo-router/js-tabs";
import { useFocusEffect } from "expo-router/react-navigation";

import { useProfileContext } from "@/contexts/profile-context";
import { getCollectorSummary } from "@/services/collection_post.service";
import {
  getMyRevokeStatus,
  REVOKE_LOCK_MESSAGE,
} from "@/services/collector.service";

type HubItem = {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

export default function CollectionHubScreen() {
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const { profile, refreshProfile } = useProfileContext();
  const [summary, setSummary] = useState<{
    totalAssigned: number;
    totalCompleted: number;
    ratingCount: number;
  } | null>(null);

  const isCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [refreshProfile]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!isCollector) {
        setSummary(null);
        return;
      }
      let active = true;
      getCollectorSummary()
        .then((res) => {
          if (active) setSummary(res?.data ?? null);
        })
        .catch(() => {
          if (active) setSummary(null);
        });
      return () => {
        active = false;
      };
    }, [isCollector]),
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)");
  };

  const openRevoke = () => {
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
  };

  const residentItems: HubItem[] = [
    {
      key: "my-posts",
      title: "Bài đăng của tôi",
      subtitle: "Theo dõi trạng thái, chọn người thu gom và xác nhận hoàn tất.",
      icon: "newspaper-outline",
      onPress: () => router.push("/my_pickup_posts"),
    },
    {
      key: "post-history",
      title: "Lịch sử bài đăng",
      subtitle: "Xem lại các bài đăng thu gom bạn đã tạo.",
      icon: "time-outline",
      onPress: () => router.push("/(tabs)/profile/post_history"),
    },
    {
      key: "points-map",
      title: "Bản đồ điểm thu gom",
      subtitle: "Xem cơ sở thu gom gần bạn và chỉ đường.",
      icon: "location-outline",
      onPress: () => router.push("/explore_map"),
    },
  ];

  const collectorItems: HubItem[] = [
    {
      key: "request-map",
      title: "Bản đồ yêu cầu",
      subtitle: "Xem các bài đăng cần thu gom quanh bạn.",
      icon: "map-outline",
      onPress: () => router.push("/collector_map"),
    },
    {
      key: "nearby",
      title: "Bài đăng gần đây",
      subtitle: "Danh sách yêu cầu thu gom trong khu vực.",
      icon: "list-outline",
      onPress: () => router.push("/collector_nearby"),
    },
    {
      key: "assigned",
      title: "Đơn đang thu gom",
      subtitle: "Đơn đã nhận, báo hoàn tất và xem lịch sử.",
      icon: "bicycle-outline",
      onPress: () => router.push("/user_accept"),
    },
    {
      key: "revoke",
      title: "Thu hồi quyền thu gom",
      subtitle: "Gửi yêu cầu và theo dõi trạng thái xét duyệt.",
      icon: "person-remove-outline",
      onPress: openRevoke,
    },
  ];

  const registerCopy =
    profile.collectorStatus === "pending"
      ? {
          title: "Đơn đăng ký đang chờ duyệt",
          subtitle: "Admin sẽ xét duyệt hồ sơ người thu gom của bạn.",
          icon: "time-outline" as const,
        }
      : profile.collectorStatus === "rejected"
        ? {
            title: "Đăng ký lại làm người thu gom",
            subtitle:
              profile.collectorRejectionReason?.trim() ||
              "Đơn trước đã bị từ chối. Bạn có thể gửi lại.",
            icon: "refresh-outline" as const,
          }
        : {
            title: "Đăng ký làm người thu gom",
            subtitle: "Gửi hồ sơ để admin xét duyệt quyền thu gom.",
            icon: "person-add-outline" as const,
          };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
        >
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Thu gom</Text>
          <Text style={styles.headerSubtitle}>
            Theo dõi bài đăng và các việc liên quan đến thu gom.
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: tabBarHeight + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {isCollector && summary ? (
          <View style={styles.summaryCard}>
            <SummaryStat
              label="Đã nhận"
              value={String(summary.totalAssigned ?? 0)}
            />
            <SummaryStat
              label="Hoàn tất"
              value={String(summary.totalCompleted ?? 0)}
            />
            <SummaryStat
              label="Đánh giá"
              value={String(summary.ratingCount ?? 0)}
            />
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>Dành cho bạn</Text>
        <View style={styles.card}>
          {residentItems.map((item, index) => (
            <HubRow
              key={item.key}
              item={item}
              bordered={index < residentItems.length - 1}
            />
          ))}
        </View>

        {!isCollector ? (
          <Pressable
            style={styles.registerCard}
            onPress={() => router.push("/collector-register")}
          >
            <View style={styles.iconWrap}>
              <Ionicons name={registerCopy.icon} size={20} color="#0A704F" />
            </View>
            <View style={styles.textWrap}>
              <Text style={styles.rowTitle}>{registerCopy.title}</Text>
              <Text style={styles.rowSubtitle}>{registerCopy.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>
        ) : (
          <>
            <Text style={styles.sectionLabel}>Người thu gom</Text>
            <View style={styles.card}>
              {collectorItems.map((item, index) => (
                <HubRow
                  key={item.key}
                  item={item}
                  bordered={index < collectorItems.length - 1}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function HubRow({ item, bordered }: { item: HubItem; bordered: boolean }) {
  return (
    <Pressable
      style={[styles.row, bordered && styles.rowBorder]}
      onPress={item.onPress}
    >
      <View style={styles.iconWrap}>
        <Ionicons name={item.icon} size={20} color="#0A704F" />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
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
  headerText: {
    flex: 1,
    paddingTop: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  summaryCard: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 14,
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0A704F",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#202938",
    marginBottom: 8,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 16,
    overflow: "hidden",
  },
  registerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#E8F8EF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
    marginRight: 8,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  rowSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
});
