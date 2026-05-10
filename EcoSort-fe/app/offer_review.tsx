import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  acceptCollectionOffer,
  cancelMyCollectionPost,
  getOfferDetailForOwner,
} from "@/services/collection_post.service";

type OfferDetail = {
  offer: {
    id: string;
    postId: string;
  };
  collector: {
    fullName: string;
    avatarUrl?: string;
    phone?: string;
    ratingCount?: number;
  };
  post: {
    id: string;
    status?: string;
    wasteType?: string;
    quantityValue?: number;
    quantityUnit?: string;
    address?: string;
    contactPhone?: string;
    paymentMethod?: string;
    imageUrl?: string;
  };
};

export default function OfferReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ offerId?: string | string[] }>();
  const offerId = Array.isArray(params.offerId) ? params.offerId[0] : params.offerId;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<OfferDetail | null>(null);
  const [contactPhone, setContactPhone] = useState("");

  const paymentMethod = "cash";

  const statusLabel = useMemo(() => {
    const s = detail?.post?.status;
    if (s === "OPEN") return "Đơn đang mở";
    if (s === "PENDING_USER_CONFIRM") return "Đang chờ bạn xác nhận";
    if (s === "ASSIGNED") return "Đơn đã được chấp nhận";
    if (s === "COMPLETED") return "Giao dịch đã hoàn tất";
    if (s === "CANCELLED") return "Đơn đã hủy";
    return "Không xác định";
  }, [detail?.post?.status]);

  useEffect(() => {
    const run = async () => {
      if (!offerId) {
        setLoading(false);
        return;
      }
      try {
        const res = await getOfferDetailForOwner(offerId);
        const data = res.data as OfferDetail;
        setDetail(data);
        setContactPhone(data?.post?.contactPhone || "");
      } catch (err: any) {
        Alert.alert("Lỗi", err?.response?.data?.message || "Không tải được chi tiết yêu cầu");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [offerId]);

  const quantityText = useMemo(() => {
    const v = detail?.post?.quantityValue;
    const u = detail?.post?.quantityUnit || "kg";
    if (typeof v !== "number") return "-";
    return `${v} ${u}`;
  }, [detail]);

  const handleAccept = async () => {
    if (!offerId) return;
    try {
      setSaving(true);
      await acceptCollectionOffer(offerId, {
        contactPhone,
        paymentMethod,
      });
      Alert.alert("Thành công", "Bạn đã chấp nhận người thu gom.");
      router.back();
    } catch (err: any) {
      Alert.alert("Lỗi", err?.response?.data?.message || "Không thể chấp nhận yêu cầu");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelPost = async () => {
    if (!detail?.post?.id) return;
    Alert.alert("Hủy đơn", "Bạn có chắc muốn hủy đơn thu gom này?", [
      { text: "Không", style: "cancel" },
      {
        text: "Hủy đơn",
        style: "destructive",
        onPress: async () => {
          try {
            setSaving(true);
            await cancelMyCollectionPost(detail.post.id);
            Alert.alert("Đã hủy", "Đơn đã được hủy.");
            router.back();
          } catch (err: any) {
            Alert.alert("Lỗi", err?.response?.data?.message || "Không thể hủy đơn");
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Xác nhận người thu gom</Text>
        <View style={styles.backBtn} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#0A704F" />
        </View>
      ) : !detail ? (
        <View style={styles.center}>
          <Text style={styles.empty}>Không có dữ liệu yêu cầu nhận đơn</Text>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Người thu gom</Text>
              <View style={styles.collectorRow}>
                {detail.collector.avatarUrl ? (
                  <Image source={{ uri: detail.collector.avatarUrl }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Text style={styles.avatarText}>
                      {detail.collector.fullName?.[0] || "C"}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{detail.collector.fullName}</Text>
                  <Text style={styles.sub}>SĐT: {detail.collector.phone || "Chưa cập nhật"}</Text>
                  <Text style={styles.sub}>
                    Lượt đánh giá: {detail.collector.ratingCount || 0}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Thông tin bài đăng</Text>
              <View style={styles.stateBox}>
                <Text style={styles.stateLabel}>Trạng thái hiện tại</Text>
                <Text style={styles.stateValue}>{statusLabel}</Text>
              </View>
              <Text style={styles.row}>Loại rác: {detail.post.wasteType || "-"}</Text>
              <Text style={styles.row}>Số lượng: {quantityText}</Text>
              <Text style={styles.row}>Địa chỉ: {detail.post.address || "-"}</Text>
              <Text style={styles.label}>Số điện thoại liên hệ</Text>
              <TextInput
                style={styles.input}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="Nhập số điện thoại liên hệ"
                keyboardType="phone-pad"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.row}>Phương thức thanh toán: Tiền mặt (cash)</Text>
            </View>
          </ScrollView>

          {detail?.post?.status === "PENDING_USER_CONFIRM" || detail?.post?.status === "OPEN" ? (
            <View style={styles.bottomBar}>
              <Pressable
                style={[styles.btn, styles.cancelBtn, saving && styles.disabled]}
                onPress={handleCancelPost}
                disabled={saving}
              >
                <Text style={styles.cancelText}>Hủy đơn</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, styles.acceptBtn, saving && styles.disabled]}
                onPress={handleAccept}
                disabled={saving}
              >
                <Text style={styles.acceptText}>{saving ? "Đang xử lý..." : "Chấp nhận thu gom"}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.bottomReadonly}>
              <Text style={styles.bottomReadonlyText}>
                Đơn này không còn ở trạng thái chờ xác nhận.
              </Text>
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFF",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#111827" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { color: "#64748B", fontSize: 14 },
  content: { padding: 16, gap: 14, paddingBottom: 140 },
  card: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  collectorRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#E5E7EB" },
  avatarFallback: { alignItems: "center", justifyContent: "center", backgroundColor: "#0A704F" },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 18 },
  name: { fontSize: 16, fontWeight: "700", color: "#111827" },
  sub: { color: "#64748B", marginTop: 3, fontSize: 13 },
  row: { color: "#334155", fontSize: 14, marginBottom: 8, lineHeight: 20 },
  stateBox: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: "#F8FAFC",
  },
  stateLabel: { color: "#64748B", fontSize: 12, marginBottom: 3 },
  stateValue: { color: "#0F172A", fontWeight: "700", fontSize: 13 },
  label: { color: "#334155", fontSize: 13, fontWeight: "600", marginTop: 6, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: "#fff",
    color: "#0F172A",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
    backgroundColor: "#F3F4F6",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    gap: 10,
  },
  bottomReadonly: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
    backgroundColor: "#F3F4F6",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  bottomReadonlyText: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  btn: {
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#FCA5A5" },
  cancelText: { color: "#B91C1C", fontWeight: "700" },
  acceptBtn: { backgroundColor: "#0A704F" },
  acceptText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.6 },
});
