import { useCallback, useState } from "react";
import {
  Image,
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

import CollectionHeroBanner from "@/components/collection/CollectionHeroBanner";
import FadeIn from "@/components/collection/FadeIn";
import { useProfileContext } from "@/contexts/profile-context";
import { getCollectorSummary } from "@/services/collection_post.service";
import {
  getMyRevokeStatus,
  REVOKE_LOCK_MESSAGE,
} from "@/services/collector.service";
import { COLLECTION } from "@/styles/collection.theme";
import { formatServiceScore } from "@/utils/service-score";
import { showAppDialog } from "@/components/ui/AppDialog";
import { openCollectorRegister } from "@/utils/collector-register-gate";

type HubItem = {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  bgColor: string;
  onPress: () => void;
};

export default function CollectionHubScreen() {
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const { profile, refreshProfile, remoteLoaded } = useProfileContext();
  const [summary, setSummary] = useState<{
    totalAssigned: number;
    totalCompleted: number;
    ratingCount: number;
    ratingAverage?: number | null;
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

  const openRevoke = () => {
    void (async () => {
      try {
        const status = await getMyRevokeStatus();
        if (status.lock?.isLocked) {
          showAppDialog(
            "Tạm khóa gửi yêu cầu",
            status.lock.message || REVOKE_LOCK_MESSAGE,
          );
          return;
        }
      } catch {
        /* continue */
      }
      router.push("/collector_revoke_request");
    })();
  };

  const residentItems: HubItem[] = [
    {
      key: "my-posts",
      title: "Đơn thu gom của tôi",
      subtitle: "Theo dõi & xác nhận",
      icon: "newspaper-outline",
      iconColor: "#087653",
      bgColor: "#E4F2E8",
      onPress: () => router.push("/my_pickup_posts"),
    },
    {
      key: "post-history",
      title: "Lịch sử bài đăng",
      subtitle: "Các bài đã tạo",
      icon: "time-outline",
      iconColor: "#1D4ED8",
      bgColor: "#EFF6FF",
      onPress: () => router.push("/my_collection_history"),
    },
    {
      key: "scrap-prices",
      title: "Bảng giá phế liệu",
      subtitle: "Giá thu mua tham khảo",
      icon: "pricetag-outline",
      iconColor: "#B45309",
      bgColor: "#FFF7ED",
      onPress: () => router.push("/scrap_prices"),
    },
  ];

  const collectorItems: HubItem[] = [
    {
      key: "request-map",
      title: "Bản đồ yêu cầu",
      subtitle: "Đơn quanh bạn",
      icon: "map-outline",
      iconColor: "#087653",
      bgColor: "#E4F2E8",
      onPress: () => router.push("/collector_map"),
    },
    {
      key: "nearby",
      title: "Yêu cầu gần đây",
      subtitle: "Danh sách khu vực",
      icon: "list-outline",
      iconColor: "#0E7490",
      bgColor: "#ECFEFF",
      onPress: () => router.push("/collector_nearby"),
    },
    {
      key: "revoke",
      title: "Thu hồi quyền",
      subtitle: "Gửi yêu cầu hủy",
      icon: "person-remove-outline",
      iconColor: "#BE123C",
      bgColor: "#FFF1F2",
      onPress: openRevoke,
    },
  ];

  const registerCopy =
    profile.collectorStatus === "pending"
      ? {
          title: "Đơn đăng ký đang chờ duyệt",
          subtitle: "Admin sẽ xét duyệt hồ sơ của bạn.",
          icon: "time-outline" as const,
          pending: true,
        }
      : profile.collectorStatus === "rejected"
        ? {
            title: "Đăng ký lại làm người thu gom",
            subtitle:
              profile.collectorRejectionReason?.trim() ||
              "Đơn trước bị từ chối — bạn có thể gửi lại.",
            icon: "refresh-outline" as const,
            pending: false,
          }
        : {
            title: "Trở thành người thu gom",
            subtitle: "Thu gom phế liệu gần bạn và tăng thu nhập xanh.",
            icon: "person-add-outline" as const,
            pending: false,
          };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Compact brand header — like Quét rác */}
      <View style={styles.topBar}>
        <Image
          source={require("@/assets/images/logo-ecosort.jpg")}
          style={styles.brandMark}
        />
        <View style={styles.topText}>
          <Text style={styles.brandName}>EcoSort</Text>
          <Text style={styles.topTitle}>Thu gom · Kết nối xanh</Text>
        </View>
        <View style={styles.topAccent}>
          <Ionicons name="bicycle-outline" size={20} color={COLLECTION.green} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 28 }}
      >
        <FadeIn>
          <CollectionHeroBanner />
        </FadeIn>

        {isCollector && summary ? (
          <FadeIn>
            <View style={styles.statsRow}>
              <MiniStat
                label="Đã nhận"
                value={String(summary.totalAssigned ?? 0)}
              />
              <MiniStat
                label="Hoàn tất"
                value={String(summary.totalCompleted ?? 0)}
              />
              <MiniStat
                label="Điểm dịch vụ"
                value={formatServiceScore(summary.ratingAverage, summary.ratingCount)}
              />
            </View>
          </FadeIn>
        ) : null}

        <FadeIn>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Dành cho bạn</Text>
            <Text style={styles.sectionHint}>Người bán phế liệu</Text>
          </View>
          <FeatureGrid
            items={
              isCollector
                ? residentItems.map((item) =>
                    item.key === "my-posts"
                      ? {
                          ...item,
                          title: "Quản lí đơn thu gom",
                          subtitle: "Yêu cầu đã gửi",
                        }
                      : item,
                  )
                : residentItems
            }
          />
        </FadeIn>

        {!isCollector ? (
          <FadeIn>
            <Pressable
              style={({ pressed }) => [
                styles.cta,
                registerCopy.pending && styles.ctaPending,
                pressed && { opacity: 0.9 },
              ]}
              onPress={() => openCollectorRegister(router, profile, remoteLoaded)}
            >
              <View
                style={[
                  styles.ctaIcon,
                  registerCopy.pending && { backgroundColor: "#FEF3C7" },
                ]}
              >
                <Ionicons
                  name={registerCopy.icon}
                  size={20}
                  color={
                    registerCopy.pending ? COLLECTION.warning : COLLECTION.green
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ctaTitle}>{registerCopy.title}</Text>
                <Text style={styles.ctaSub}>{registerCopy.subtitle}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLLECTION.greenSoft}
              />
            </Pressable>
          </FadeIn>
        ) : (
          <FadeIn>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Người thu gom</Text>
              <Text style={styles.sectionHint}>Công cụ nhận đơn</Text>
            </View>
            <FeatureGrid items={collectorItems} />
          </FadeIn>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

function FeatureGrid({ items }: { items: HubItem[] }) {
  const lastWide = items.length % 2 === 1;
  return (
    <View style={styles.grid}>
      {items.map((item, index) => (
        <FeatureTile
          key={item.key}
          item={item}
          wide={lastWide && index === items.length - 1}
        />
      ))}
    </View>
  );
}

function FeatureTile({ item, wide }: { item: HubItem; wide?: boolean }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.tile,
        wide && styles.tileWide,
        pressed && { opacity: 0.88 },
      ]}
      onPress={item.onPress}
    >
      <View style={[styles.tileIcon, { backgroundColor: item.bgColor }, wide && styles.tileIconWide]}>
        <Ionicons name={item.icon} size={22} color={item.iconColor} />
      </View>
      <View style={wide ? styles.tileWideCopy : undefined}>
        <Text style={[styles.tileTitle, wide && styles.tileTitleWide]}>{item.title}</Text>
        <Text style={[styles.tileSub, wide && styles.tileSubWide]}>{item.subtitle}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLLECTION.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  topText: { flex: 1 },
  brandName: {
    color: COLLECTION.greenMid,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 2,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  topAccent: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 18,
    gap: 10,
  },
  miniStat: {
    flex: 1,
    backgroundColor: COLLECTION.surface,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  miniValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.green,
  },
  miniLabel: {
    marginTop: 2,
    fontSize: 11,
    color: COLLECTION.muted,
    fontWeight: "600",
  },
  sectionHead: {
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  sectionHint: {
    marginTop: 2,
    fontSize: 12,
    color: COLLECTION.muted,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 18,
  },
  tileWide: {
    width: "100%",
    minHeight: 92,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  tileIconWide: {
    marginBottom: 0,
  },
  tileWideCopy: {
    alignItems: "center",
  },
  tileTitleWide: {
    textAlign: "center",
  },
  tileSubWide: {
    textAlign: "center",
  },
  tile: {
    width: "47%",
    backgroundColor: COLLECTION.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    minHeight: 118,
    ...COLLECTION.shadow,
  },
  tileIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    marginBottom: 3,
  },
  tileSub: {
    fontSize: 12,
    color: COLLECTION.muted,
    lineHeight: 16,
  },
  cta: {
    marginHorizontal: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLLECTION.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLLECTION.greenPale,
    ...COLLECTION.shadow,
  },
  ctaPending: {
    backgroundColor: COLLECTION.warningBg,
    borderColor: "#FDE68A",
  },
  ctaIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    marginBottom: 2,
  },
  ctaSub: {
    fontSize: 12,
    color: COLLECTION.muted,
    lineHeight: 16,
  },
});
