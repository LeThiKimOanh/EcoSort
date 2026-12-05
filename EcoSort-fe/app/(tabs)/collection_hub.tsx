import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { ScoreStars } from "@/components/collection/ServiceStars";
import { formatServiceScore } from "@/utils/service-score";
import { showAppDialog } from "@/components/ui/AppDialog";
import { openCollectorRegister } from "@/utils/collector-register-gate";
import {
  getCollectorSubscription,
  type CollectorSubscription,
} from "@/services/collector_subscription.service";

const SUBSCRIPTION_STATUS: Record<
  CollectorSubscription["status"],
  { label: string; color: string; background: string }
> = {
  TRIAL: { label: "Đang dùng thử", color: "#15803D", background: "#DCFCE7" },
  ACTIVE: { label: "Đang hoạt động", color: "#15803D", background: "#DCFCE7" },
  EXPIRED: { label: "Đã hết hạn", color: "#B91C1C", background: "#FEE2E2" },
  CANCELLED: { label: "Đã hủy", color: "#64748B", background: "#E2E8F0" },
};

function formatSubscriptionDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("vi-VN");
}

import {
  getCollectorSubscription,
  type CollectorSubscription,
} from "@/services/collector_subscription.service";

const SUBSCRIPTION_STATUS: Record<
  CollectorSubscription["status"],
  { label: string; color: string; background: string }
> = {
  TRIAL: { label: "Đang dùng thử", color: "#15803D", background: "#DCFCE7" },
  ACTIVE: { label: "Đang hoạt động", color: "#15803D", background: "#DCFCE7" },
  EXPIRED: { label: "Đã hết hạn", color: "#B91C1C", background: "#FEE2E2" },
  CANCELLED: { label: "Đã hủy", color: "#64748B", background: "#E2E8F0" },
};

function formatSubscriptionDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("vi-VN");
}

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
  const [subscription, setSubscription] =
    useState<CollectorSubscription | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState("");
  const subscriptionRequestId = useRef(0);

  const isCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  const loadSubscription = useCallback(
    async (isActive: () => boolean = () => true) => {
      const requestId = ++subscriptionRequestId.current;
      setSubscriptionLoading(true);
      setSubscriptionError("");
      try {
        const result = await getCollectorSubscription();
        if (isActive() && requestId === subscriptionRequestId.current) {
          setSubscription(result);
        }
      } catch (loadError: unknown) {
        if (isActive() && requestId === subscriptionRequestId.current) {
          setSubscription(null);
          setSubscriptionError(
            loadError instanceof Error
              ? loadError.message
              : "Không thể tải thông tin gói dịch vụ.",
          );
        }
      } finally {
        if (isActive() && requestId === subscriptionRequestId.current) {
          setSubscriptionLoading(false);
        }
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [refreshProfile]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!isCollector) {
        subscriptionRequestId.current += 1;
        setSubscription(null);
        setSubscriptionError("");
        setSubscriptionLoading(false);
        return;
      }
      let active = true;
      void loadSubscription(() => active);
      return () => {
        active = false;
      };
    }, [isCollector, loadSubscription]),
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
                value={
                  Number(summary.ratingCount)
                    ? formatServiceScore(summary.ratingAverage, summary.ratingCount)
                    : "—"
                }
                average={summary.ratingAverage}
                count={summary.ratingCount}
              />
            </View>
          </FadeIn>
        ) : null}

        {isCollector ? (
          <FadeIn>
            {subscriptionLoading ? (
              <View
                style={[styles.subscriptionCard, styles.subscriptionLoading]}
              >
                <ActivityIndicator color={COLLECTION.green} />
                <Text style={styles.subscriptionLoadingText}>
                  Đang tải gói dịch vụ...
                </Text>
              </View>
            ) : subscriptionError ? (
              <View style={styles.subscriptionCard}>
                <Text style={styles.subscriptionError}>
                  {subscriptionError}
                </Text>
                <Pressable
                  style={styles.subscriptionRetry}
                  onPress={() => void loadSubscription()}
                >
                  <Text style={styles.subscriptionRetryText}>Thử tải lại</Text>
                </Pressable>
              </View>
            ) : subscription ? (
              <CollectorSubscriptionCard
                subscription={subscription}
                onManage={() => router.push("/collector-subscription")}
              />
            ) : null}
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
              onPress={() =>
                openCollectorRegister(router, profile, remoteLoaded)
              }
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

function CollectorSubscriptionCard({
  subscription,
  onManage,
}: {
  subscription: CollectorSubscription;
  onManage: () => void;
}) {
  const status = SUBSCRIPTION_STATUS[subscription.status];
  const totalPeriodMs =
    new Date(subscription.endsAt).getTime() -
    new Date(subscription.startsAt).getTime();
  const totalPeriodDays =
    totalPeriodMs > 0 ? Math.ceil(totalPeriodMs / 86400000) : 0;
  const progress =
    subscription.status !== "CANCELLED" && totalPeriodDays > 0
      ? Math.min(1, Math.max(0, subscription.remainingDays / totalPeriodDays))
      : 0;
  const remainingLabel =
    subscription.status === "CANCELLED"
      ? "Gói đã hủy"
      : subscription.status === "EXPIRED" || subscription.remainingDays <= 0
        ? "Đã hết hạn"
        : `Còn ${subscription.remainingDays} ngày`;

  return (
    <View style={styles.subscriptionCard}>
      <View style={styles.subscriptionHeader}>
        <Text style={styles.subscriptionTitle}>Gói dịch vụ người thu gom</Text>
        <View
          style={[
            styles.subscriptionStatusPill,
            { backgroundColor: status.background },
          ]}
        >
          <Text
            style={[styles.subscriptionStatusText, { color: status.color }]}
          >
            {status.label}
          </Text>
        </View>
      </View>

      <View style={styles.subscriptionRemainingRow}>
        <Text style={[styles.subscriptionRemaining, { color: status.color }]}>
          {remainingLabel}
        </Text>
        <Ionicons name="diamond-outline" size={27} color={COLLECTION.green} />
      </View>
      <Text style={styles.subscriptionExpiry}>
        Thời hạn đến {formatSubscriptionDate(subscription.endsAt)}
      </Text>

      <View
        style={styles.subscriptionProgressTrack}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(progress * 100),
        }}
      >
        <View
          style={[
            styles.subscriptionProgressFill,
            { width: `${progress * 100}%`, backgroundColor: status.color },
          ]}
        />
      </View>

      <View style={styles.subscriptionPlanMeta}>
        <Text style={styles.subscriptionMetaText}>Miễn phí tháng đầu</Text>
        <Text style={styles.subscriptionMetaText}>
          {subscription.renewalPrice.toLocaleString("vi-VN")}đ/tháng tiếp theo
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.subscriptionManageButton,
          pressed && { opacity: 0.88 },
        ]}
        onPress={onManage}
      >
        <Text style={styles.subscriptionManageText}>Quản lý gói dịch vụ</Text>
        <Ionicons name="chevron-forward" size={19} color="#fff" />
      </Pressable>
    </View>
  );
}

function MiniStat({
  label,
  value,
  average,
  count,
}: {
  label?: string;
  value: string;
  average?: number | null;
  count?: number;
}) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniValue}>{value}</Text>
      {count != null ? (
        <View style={styles.miniStars}>
          <ScoreStars average={average} count={count} size={12} />
        </View>
      ) : (
        <Text style={styles.miniLabel}>{label}</Text>
      )}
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
      <View
        style={[
          styles.tileIcon,
          { backgroundColor: item.bgColor },
          wide && styles.tileIconWide,
        ]}
      >
        <Ionicons name={item.icon} size={22} color={item.iconColor} />
      </View>
      <View style={wide ? styles.tileWideCopy : undefined}>
        <Text style={[styles.tileTitle, wide && styles.tileTitleWide]}>
          {item.title}
        </Text>
        <Text style={[styles.tileSub, wide && styles.tileSubWide]}>
          {item.subtitle}
        </Text>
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
  subscriptionCard: {
    marginHorizontal: 16,
    marginBottom: 18,
    padding: 16,
    backgroundColor: COLLECTION.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  subscriptionLoading: {
    minHeight: 116,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  subscriptionLoadingText: {
    fontSize: 13,
    color: COLLECTION.muted,
    fontWeight: "600",
  },
  subscriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  subscriptionTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: COLLECTION.text,
  },
  subscriptionStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  subscriptionStatusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  subscriptionRemainingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  subscriptionRemaining: {
    fontSize: 23,
    fontWeight: "800",
  },
  subscriptionExpiry: {
    marginTop: 2,
    fontSize: 12,
    color: COLLECTION.muted,
  },
  subscriptionProgressTrack: {
    height: 8,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#E9EFEB",
    marginTop: 14,
  },
  subscriptionProgressFill: {
    height: "100%",
    borderRadius: 999,
  },
  subscriptionPlanMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  subscriptionMetaText: {
    fontSize: 11,
    color: COLLECTION.muted,
  },
  subscriptionManageButton: {
    minHeight: 44,
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: COLLECTION.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  subscriptionManageText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  subscriptionError: {
    fontSize: 13,
    color: "#B91C1C",
    lineHeight: 19,
  },
  subscriptionRetry: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLLECTION.greenPale,
  },
  subscriptionRetryText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLLECTION.greenDark,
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
  miniStars: { marginTop: 6 },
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
