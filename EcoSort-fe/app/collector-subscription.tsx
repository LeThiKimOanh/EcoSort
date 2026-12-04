import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import {
  getCollectorSubscription,
  type CollectorPayment,
  type CollectorSubscription,
} from "@/services/collector_subscription.service";

const money = (amount: number) => `${amount.toLocaleString("vi-VN")} VNĐ`;
const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("vi-VN") : "—";

const STATUS: Record<
  CollectorSubscription["status"],
  { label: string; color: string }
> = {
  TRIAL: { label: "Đang dùng thử", color: "#B45309" },
  ACTIVE: { label: "Đang hoạt động", color: "#15803D" },
  EXPIRED: { label: "Hết hạn", color: "#B91C1C" },
  CANCELLED: { label: "Đã hủy", color: "#64748B" },
};

const PAYMENT_STATUS: Record<CollectorPayment["status"], string> = {
  CREATED: "Chưa gửi xác nhận",
  PENDING_CONFIRMATION: "Chờ Admin xác nhận",
  PAID: "Đã thanh toán",
  REJECTED: "Bị từ chối",
};

export default function CollectorSubscriptionScreen() {
  const router = useRouter();
  const [subscription, setSubscription] =
    useState<CollectorSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      setSubscription(await getCollectorSubscription());
    } catch (loadError) {
      setSubscription(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể tải thông tin gói dịch vụ.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const renew = () => {
    if (!subscription?.canRenew || subscription.hasPendingPayment) return;
    router.push("/collector-payment");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </Pressable>
        <Text style={styles.headerTitle}>Quản lý gói dịch vụ</Text>
        <View style={styles.back} />
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#0A704F" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => void load()}>
            <Text style={styles.retryText}>Thử lại</Text>
          </Pressable>
        </View>
      ) : subscription ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.packageCard}>
            <View style={styles.titleRow}>
              <View style={styles.packageIcon}>
                <Ionicons name="leaf" size={22} color="#0A704F" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.packageName}>
                  {subscription.packageName === "Collector"
                    ? "Người thu gom (Collector)"
                    : subscription.packageName}
                </Text>
                <Text
                  style={[
                    styles.status,
                    { color: STATUS[subscription.status].color },
                  ]}
                >
                  {STATUS[subscription.status].label}
                </Text>
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={styles.periodHeading}>Thời hạn gói</Text>
            <InfoRow label="Ngày bắt đầu" value={date(subscription.startsAt)} />
            <InfoRow label="Ngày kết thúc" value={date(subscription.endsAt)} />
            <InfoRow
              label="Số ngày còn lại"
              value={`${subscription.remainingDays} ngày`}
              emphasize
            />
            <InfoRow
              label="Gia hạn"
              value={`${money(subscription.renewalPrice)}/tháng`}
            />
          </View>

          {subscription.status === "TRIAL" ? (
            <View style={styles.notice}>
              <Ionicons name="gift-outline" size={20} color="#B45309" />
              <Text style={styles.noticeText}>
                Bạn đang dùng thử miễn phí. Không cần thanh toán trong thời gian
                này.
              </Text>
            </View>
          ) : null}
          {subscription.remainingDays > 0 && subscription.remainingDays <= 3 ? (
            <View style={styles.reminder}>
              <Ionicons name="time-outline" size={20} color="#C2410C" />
              <Text style={styles.noticeText}>
                Gói dịch vụ sắp hết hạn. Hãy gia hạn để tiếp tục sử dụng các
                tính năng dành cho Tài khoản người thu gom .
              </Text>
            </View>
          ) : null}
          {subscription.hasPendingPayment ? (
            <View style={styles.pending}>
              <Ionicons name="hourglass-outline" size={20} color="#1D4ED8" />
              <Text style={styles.noticeText}>
                Xác nhận thanh toán của bạn đang chờ Admin kiểm tra. Gói chưa
                được gia hạn trong thời gian chờ.
              </Text>
            </View>
          ) : null}

          {subscription.canRenew && !subscription.hasPendingPayment ? (
            <Pressable style={styles.primaryButton} onPress={renew}>
              <Text style={styles.primaryButtonText}>Gia hạn ngay</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </Pressable>
          ) : null}

          <Text style={styles.sectionTitle}>Lịch sử thanh toán</Text>
          {subscription.payments.filter(
            (payment) => payment.status !== "CREATED",
          ).length ? (
            subscription.payments
              .filter((payment) => payment.status !== "CREATED")
              .map((payment) => (
                <View key={payment.id} style={styles.paymentCard}>
                  <View style={styles.paymentTop}>
                    <Text style={styles.paymentCode}>
                      {payment.paymentCode}
                    </Text>
                    <Text style={styles.paymentAmount}>
                      {money(payment.amount)}
                    </Text>
                  </View>
                  <Text style={styles.paymentStatus}>
                    {PAYMENT_STATUS[payment.status]}
                  </Text>
                  <Text style={styles.paymentDate}>
                    {date(payment.submittedAt || payment.createdAt)}
                  </Text>
                  {payment.rejectionReason ? (
                    <Text style={styles.rejection}>
                      {payment.rejectionReason}
                    </Text>
                  ) : null}
                </View>
              ))
          ) : (
            <Text style={styles.emptyHistory}>Chưa có lịch sử thanh toán.</Text>
          )}
        </ScrollView>
      ) : (
        <View style={styles.center}>
          <Text style={styles.error}>
            Không tìm thấy thông tin gói dịch vụ.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function InfoRow({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, emphasize && styles.infoEmphasize]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F8F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  content: { padding: 18, paddingBottom: 36 },
  packageCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE8E0",
    padding: 18,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  packageIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  packageName: { fontSize: 19, fontWeight: "800", color: "#14532D" },
  status: { marginTop: 4, fontSize: 13, fontWeight: "700" },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 16 },
  periodHeading: {
    marginBottom: 12,
    color: "#14532D",
    fontSize: 13,
    fontWeight: "800",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 13,
  },
  infoLabel: { fontSize: 13, color: "#64748B" },
  infoValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "right",
  },
  infoEmphasize: { color: "#0A704F", fontSize: 15 },
  notice: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#FFFBEB",
    marginTop: 14,
  },
  reminder: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#FFF7ED",
    marginTop: 14,
  },
  pending: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    marginTop: 14,
  },
  noticeText: { flex: 1, color: "#334155", fontSize: 13, lineHeight: 19 },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 18,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: "#0A704F",
  },
  primaryButtonText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  sectionTitle: {
    marginTop: 26,
    marginBottom: 10,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  paymentCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  paymentTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  paymentCode: { flex: 1, color: "#0F172A", fontWeight: "700", fontSize: 13 },
  paymentAmount: { color: "#0A704F", fontWeight: "800", fontSize: 13 },
  paymentStatus: {
    marginTop: 8,
    fontWeight: "700",
    fontSize: 13,
    color: "#334155",
  },
  paymentDate: { marginTop: 4, fontSize: 12, color: "#64748B" },
  rejection: { marginTop: 8, fontSize: 12, color: "#B91C1C", lineHeight: 18 },
  emptyHistory: { paddingVertical: 14, color: "#64748B", fontSize: 13 },
  error: { textAlign: "center", color: "#B91C1C", lineHeight: 20 },
  retry: {
    marginTop: 12,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: "#0A704F",
  },
  retryText: { color: "#fff", fontWeight: "700" },
});
