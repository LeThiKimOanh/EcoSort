import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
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
import { showAppDialog } from "@/components/ui/AppDialog";

import { useLocalSearchParams, useRouter } from "expo-router";

import {
  acceptCollectionOffer,
  cancelMyCollectionPost,
  getOfferDetailForOwner,
  rejectCollectionOffer,
} from "@/services/collection_post.service";
import {
  collectionFlowStatusLabel,
  normalizeCollectionFlowStatus,
  wasteTypeLabelVi,
} from "@/utils/collection-status";
import { ServiceStars } from "@/components/collection/ServiceStars";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

type OfferDetail = {
  offer: {
    id: string;
    post_id: string;
    message?: string | null;
  };

  collector: {
    full_name: string;

    avatar_url?: string;
    avatarUrl?: string;
    fullName?: string;

    phone?: string;
    vehicle_type?: string;
    vehicleType?: string;
    service_area?: string;
    serviceArea?: string;

    rating_count?: number;
    ratingCount?: number;
    rating_average?: number | null;
    ratingAverage?: number | null;
  };

  post: {
    id: string;

    approval_status?: string;

    collection_status?: string;
    collectionStatus?: string;

    waste_type?: string;
    wasteType?: string;

    quantity_value?: number | string;
    quantityValue?: number | string;

    quantity_unit?: string;
    quantityUnit?: string;

    address?: string;

    contact_phone?: string;
    contactPhone?: string;

    payment_method?: string;

    image_url?: string;
    images?: string[];
  };
};

function contactPhoneMessage(value: string) {
  const raw = value.trim();
  if (!raw) return "Hãy nhập số điện thoại để người thu gom liên lạc.";
  const compact = raw.replace(/[\s.-]/g, "");
  let digits = compact;
  if (digits.startsWith("+84")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("84")) digits = `0${digits.slice(2)}`;
  if (!/^\d+$/.test(digits)) {
    return "Số điện thoại không đúng. Chỉ nhập chữ số, bắt đầu bằng 0.";
  }
  if (digits.length < 10) return "Số điện thoại chưa đủ. Hãy nhập đủ 10 số.";
  if (!/^0(3|5|7|8|9)\d{8}$/.test(digits)) {
    return "Số điện thoại không đúng. Hãy nhập số di động 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.";
  }
  return "";
}

export default function OfferReviewScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    offerId?: string | string[];
  }>();

  const offerId = Array.isArray(params.offerId)
    ? params.offerId[0]
    : params.offerId;

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<OfferDetail | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [contactPhone, setContactPhone] = useState("");

  const paymentMethod = "cash";

  const loadDetail = useCallback(async () => {
    try {
      if (!offerId) return;

      setLoading(true);
      const res = await getOfferDetailForOwner(offerId);

      const data = res.data;

      setAvatarFailed(false);
      setDetail(data);

      setContactPhone(
        data?.post?.contactPhone || data?.post?.contact_phone || "",
      );
    } catch (err: any) {
      showAppDialog(
        "Lỗi",
        err?.response?.data?.message || "Không tải được chi tiết yêu cầu",
      );
    } finally {
      setLoading(false);
    }
  }, [offerId]);

  useEffect(() => {
    void Promise.resolve().then(loadDetail);
  }, [loadDetail]);

  const statusLabel = useMemo(() => {
    return collectionFlowStatusLabel(
      detail?.post?.collection_status || detail?.post?.collectionStatus,
    );
  }, [detail?.post?.collection_status, detail?.post?.collectionStatus]);

  const quantityText = useMemo(() => {
    const raw = detail?.post?.quantityValue ?? detail?.post?.quantity_value;
    const v = Number(raw);
    const u = detail?.post?.quantityUnit || detail?.post?.quantity_unit || "kg";

    if (!Number.isFinite(v)) return "-";

    return `${v} ${u}`;
  }, [detail]);

  const phoneError = useMemo(() => contactPhoneMessage(contactPhone), [contactPhone]);

  const handleAccept = async () => {
    try {
      if (!offerId || phoneError) return;

      setSaving(true);

      await acceptCollectionOffer(offerId, {
        contactPhone: contactPhone.trim(),
        paymentMethod,
      });

      showAppDialog("Đã nhận thu gom", "Đơn chuyển sang mục Đang gom.", [
        {
          text: "OK",
          onPress: () =>
            router.replace({
              pathname: "/my_pickup_posts",
              params: { tab: "COLLECTING" },
            }),
        },
      ]);
    } catch (err: any) {
      showAppDialog(
        "Lỗi",
        err?.response?.data?.message || "Không thể chấp nhận yêu cầu",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!offerId) return;
    showAppDialog(
      "Từ chối yêu cầu",
      "Bạn từ chối người thu gom này? Bài đăng vẫn giữ để người khác nhận.",
      [
        { text: "Không", style: "cancel" },
        {
          text: "Từ chối",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);
              await rejectCollectionOffer(offerId);
              showAppDialog(
                "Đã từ chối",
                "Yêu cầu thu gom này đã bị từ chối.",
              );
              router.back();
            } catch (err: any) {
              showAppDialog(
                "Lỗi",
                err?.response?.data?.message || "Không thể từ chối yêu cầu",
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const handleCancelPost = async () => {
    if (!detail?.post?.id) return;

    showAppDialog("Hủy đơn", "Bạn có chắc muốn hủy đơn thu gom này?", [
      {
        text: "Không",
        style: "cancel",
      },
      {
        text: "Hủy đơn",
        style: "destructive",

        onPress: async () => {
          try {
            setSaving(true);

            await cancelMyCollectionPost(detail.post.id);

            showAppDialog("Đã hủy", "Đơn đã được hủy.");

            router.back();
          } catch (err: any) {
            showAppDialog(
              "Lỗi",
              err?.response?.data?.message || "Không thể hủy đơn",
            );
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#0A704F" />
      </SafeAreaView>
    );
  }

  const rawAvatar = detail?.collector.avatar_url || detail?.collector.avatarUrl;
  const collectorAvatar = rawAvatar ? resolveAvatarDisplayUrl(rawAvatar) : "";

  if (!detail) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.empty}>Không có dữ liệu yêu cầu</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={21} color="#0F172A" />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Xác nhận người thu gom</Text>
          <Text style={styles.headerSubtitle}>
            Kiểm tra thông tin trước khi duyệt
          </Text>
        </View>

        <View style={styles.backBtnPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="person-outline" size={18} color="#0A704F" />
            </View>
            <Text style={styles.sectionTitle}>Người thu gom</Text>
          </View>

          <View style={styles.collectorRow}>
            {collectorAvatar && !avatarFailed ? (
              <Image
                source={{ uri: collectorAvatar }}
                style={styles.avatar}
                resizeMode="cover"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>
                  {(detail.collector.full_name || detail.collector.fullName || "C")[0]}
                </Text>
              </View>
            )}

            <View style={styles.collectorInfo}>
              <Text style={styles.name}>
                {detail.collector.full_name || detail.collector.fullName}
              </Text>

              <ServiceStars
                average={detail.collector.rating_average ?? detail.collector.ratingAverage}
                count={detail.collector.rating_count ?? detail.collector.ratingCount}
                size={18}
              />

              <View style={styles.miniInfoRow}>
                <Ionicons name="call-outline" size={14} color="#64748B" />
                <Text style={styles.sub}>
                  {detail.collector.phone || "Chưa cập nhật"}
                </Text>
              </View>
              <View style={styles.miniInfoRow}>
                <Ionicons name="bicycle-outline" size={14} color="#64748B" />
                <Text style={styles.sub}>
                  {detail.collector.vehicle_type ||
                    detail.collector.vehicleType ||
                    "Chưa cập nhật phương tiện"}
                </Text>
              </View>
              <View style={styles.miniInfoRow}>
                <Ionicons name="map-outline" size={14} color="#64748B" />
                <Text style={styles.sub}>
                  {detail.collector.service_area ||
                    detail.collector.serviceArea ||
                    "Chưa cập nhật khu vực thu gom"}
                </Text>
              </View>
            </View>
          </View>
          {detail.offer?.message ? (
            <Text style={styles.offerNote}>Lời nhắn: {detail.offer.message}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="document-text-outline"
                size={18}
                color="#0A704F"
              />
            </View>
            <Text style={styles.sectionTitle}>Thông tin bài đăng</Text>
          </View>

          {detail.post.image_url || detail.post.images?.[0] ? (
            <Image
              source={{
                uri: detail.post.image_url || detail.post.images?.[0] || "",
              }}
              style={styles.postImage}
            />
          ) : null}

          <View style={styles.stateBox}>
            <View>
              <Text style={styles.stateLabel}>Trạng thái hiện tại</Text>
              <Text style={styles.stateValue}>{statusLabel}</Text>
            </View>
            <View style={styles.stateBadge}>
              <Ionicons name="ellipse" size={7} color="#0A704F" />
              <Text style={styles.stateBadgeText}>Đang xử lý</Text>
            </View>
          </View>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons name="trash-outline" size={16} color="#64748B" />
              <Text style={styles.infoLabel}>Loại phế liệu</Text>
              <Text style={styles.infoValue}>
                {wasteTypeLabelVi(detail.post.waste_type || detail.post.wasteType)}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="scale-outline" size={16} color="#64748B" />
              <Text style={styles.infoLabel}>Số lượng</Text>
              <Text style={styles.infoValue}>{quantityText}</Text>
            </View>

            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={16} color="#64748B" />
              <View style={styles.addressContent}>
                <Text style={styles.infoLabel}>Địa chỉ</Text>
                <Text style={styles.addressText}>
                  {detail.post.address || "-"}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.label}>Số điện thoại liên hệ</Text>

          <View style={[styles.inputWrap, phoneError ? styles.inputWrapError : null]}>
            <Ionicons
              name="call-outline"
              size={17}
              color={phoneError ? "#B91C1C" : "#64748B"}
            />
            <TextInput
              style={styles.input}
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="Nhập số điện thoại liên hệ"
              keyboardType="phone-pad"
              placeholderTextColor="#94A3B8"
              maxLength={15}
            />
          </View>
          {phoneError ? <Text style={styles.phoneError}>{phoneError}</Text> : null}

          <View style={styles.paymentBox}>
            <View style={styles.paymentIcon}>
              <Ionicons name="cash-outline" size={18} color="#0A704F" />
            </View>
            <View>
              <Text style={styles.paymentLabel}>Phương thức thanh toán</Text>
              <Text style={styles.paymentValue}>Tiền mặt</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {normalizeCollectionFlowStatus(
        detail?.post?.collection_status || detail?.post?.collectionStatus,
      ) === "WAITING_COLLECTOR" ? (
        <View style={styles.bottomBar}>
          <Pressable
            style={[styles.btn, styles.cancelBtn, saving && styles.disabled]}
            onPress={handleCancelPost}
            disabled={saving}
          >
            <Ionicons name="trash-outline" size={18} color="#B91C1C" />
            <Text style={styles.cancelText}>Hủy đơn</Text>
          </Pressable>

          <Pressable
            style={[styles.btn, styles.cancelBtn, saving && styles.disabled]}
            onPress={handleReject}
            disabled={saving}
          >
            <Ionicons name="close-circle-outline" size={18} color="#B91C1C" />
            <Text style={styles.cancelText}>Từ chối</Text>
          </Pressable>

          <Pressable
            style={[
              styles.btn,
              styles.acceptBtn,
              (saving || !!phoneError) && styles.disabled,
            ]}
            onPress={handleAccept}
            disabled={saving || !!phoneError}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color="#fff"
              />
            )}
            <Text style={styles.acceptText}>
              {saving ? "Đang xử lý..." : "Chấp nhận thu gom"}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.bottomReadonly}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color="#64748B"
          />
          <Text style={styles.bottomReadonlyText}>
            Đơn này không còn ở trạng thái chờ xác nhận.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },

  empty: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "500",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: "#F8FAFC",
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },

  backBtnPlaceholder: {
    width: 40,
    height: 40,
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },

  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 150,
    gap: 14,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 22,
    padding: 16,
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },

  collectorRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginRight: 14,
    backgroundColor: "#E2E8F0",
  },

  avatarFallback: {
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 22,
  },

  collectorInfo: {
    flex: 1,
  },

  name: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 7,
  },

  miniInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },

  sub: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "500",
  },
  offerNote: {
    marginTop: 12,
    color: "#334155",
    fontSize: 13,
    lineHeight: 18,
  },

  postImage: {
    width: "100%",
    height: 220,
    borderRadius: 18,
    marginBottom: 14,
    backgroundColor: "#E2E8F0",
  },

  stateBox: {
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 16,
    padding: 13,
    marginBottom: 14,
    backgroundColor: "#F0FDF4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  stateLabel: {
    color: "#64748B",
    fontSize: 12,
    marginBottom: 4,
    fontWeight: "600",
  },

  stateValue: {
    color: "#0F172A",
    fontWeight: "800",
    fontSize: 14,
  },

  stateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  stateBadgeText: {
    color: "#0A704F",
    fontSize: 12,
    fontWeight: "700",
  },

  infoBox: {
    borderRadius: 16,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EEF2F7",
    padding: 12,
    marginBottom: 14,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },

  infoLabel: {
    width: 82,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },

  infoValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "700",
  },

  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 6,
  },

  addressContent: {
    flex: 1,
  },

  addressText: {
    marginTop: 4,
    fontSize: 13,
    color: "#0F172A",
    lineHeight: 19,
    fontWeight: "600",
  },

  row: {
    color: "#334155",
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },

  label: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
  },

  inputWrap: {
    height: 48,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 15,
    paddingHorizontal: 12,
    marginBottom: 6,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inputWrapError: {
    borderColor: "#B91C1C",
    backgroundColor: "#FEF2F2",
  },
  phoneError: {
    color: "#B91C1C",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
    marginBottom: 12,
  },

  input: {
    flex: 1,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 0,
  },

  paymentBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EEF2F7",
    borderRadius: 16,
    padding: 12,
  },

  paymentIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  paymentLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
    marginBottom: 2,
  },

  paymentValue: {
    fontSize: 14,
    color: "#0F172A",
    fontWeight: "800",
  },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 30,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    flexDirection: "row",
    gap: 10,
  },

  bottomReadonly: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 30,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  bottomReadonlyText: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
  },

  btn: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  cancelBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },

  cancelText: {
    color: "#B91C1C",
    fontWeight: "800",
    fontSize: 14,
  },

  acceptBtn: {
    backgroundColor: "#0A704F",
    shadowColor: "#0A704F",
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },

  acceptText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },

  disabled: {
    opacity: 0.65,
  },
});
