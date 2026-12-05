import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useProfileContext } from "@/contexts/profile-context";
import {
  getMyCollectorApplication,
  submitCollectorRequest,
} from "@/services/collector.service";
import {
  getScrapMaterialPrices,
  type ScrapMaterialPrice,
} from "@/services/scrap_material.service";
import { getToken } from "@/utils/storage";
import ServiceAreaMapPicker from "@/components/map/ServiceAreaMapPicker";
import { COLLECTION } from "@/styles/collection.theme";
import { isPersonalProfileComplete } from "@/utils/collector-register-gate";
import { showAppDialog } from "@/components/ui/AppDialog";

export default function CollectorRegisterScreen() {
  const router = useRouter();
  const { profile, refreshProfile } = useProfileContext();
  const [authChecked, setAuthChecked] = useState(false);
  const [materials, setMaterials] = useState<ScrapMaterialPrice[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [vehicle, setVehicle] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [serviceGeo, setServiceGeo] = useState<{
    latitude: number;
    longitude: number;
    diameterKm: number;
  } | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastAppNote, setLastAppNote] = useState<string | null>(null);

  const collectorStatus = profile.collectorStatus;

  useEffect(() => {
    let alive = true;
    (async () => {
      const token = await getToken();
      if (!alive) return;
      if (!token) {
        Alert.alert(
          "Cần đăng nhập",
          "Vui lòng đăng nhập để gửi đơn đăng ký thu gom.",
          [{ text: "OK", onPress: () => router.replace("/(auth)/login") }],
        );
      }
      setAuthChecked(true);
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await getScrapMaterialPrices();
        if (alive) setMaterials(Array.isArray(list) ? list : []);
      } catch {
        if (alive) setMaterials([]);
      } finally {
        if (alive) setLoadingCats(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (collectorStatus !== "approved" && collectorStatus !== "pending") {
      let alive = true;
      getMyCollectorApplication()
        .then((app) => {
          if (!alive || !app) return;
          if (app.status === "rejected" && app.rejectionReason)
            setLastAppNote(app.rejectionReason);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }
    return undefined;
  }, [collectorStatus]);

  const materialGroups = useMemo(() => {
    const groups = new Map<string, ScrapMaterialPrice[]>();
    for (const item of materials) {
      const key = item.category_name?.trim() || "Khác";
      const bucket = groups.get(key) ?? [];
      bucket.push(item);
      groups.set(key, bucket);
    }
    return [...groups.entries()];
  }, [materials]);

  const selectedMaterials = materials.filter((item) =>
    selectedIds.includes(item.id),
  );

  const toggleCategory = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const toggleAllMaterials = useCallback(() => {
    setSelectedIds((prev) =>
      prev.length === materials.length ? [] : materials.map((item) => item.id),
    );
  }, [materials]);

  const banner = useMemo(() => {
    if (collectorStatus === "approved") {
      return {
        tone: "#DCFCE7" as const,
        border: "#16A34A",
        icon: "checkmark-circle-outline" as const,
        title: "Bạn đã là người thu gom được duyệt",
        text: "Có thể dùng các tính năng thu gom khi được triển khai trong ứng dụng.",
      };
    }
    if (collectorStatus === "pending") {
      return {
        tone: "#FEF9C3" as const,
        border: "#CA8A04",
        icon: "time-outline" as const,
        title: "Đơn của bạn đang chờ admin duyệt",
        text: "Bạn sẽ nhận thông báo khi có kết quả.",
      };
    }
    return null;
  }, [collectorStatus]);

  const onSubmit = async () => {
    if (collectorStatus === "approved" || collectorStatus === "pending") return;
    if (!isPersonalProfileComplete(profile)) {
      showAppDialog(
        "Chưa đủ thông tin cá nhân",
        "Bạn chưa cập nhật đầy đủ thông tin cá nhân cần thiết. Để có thể gửi đơn đăng kí, vui lòng hoàn thiện thông tin cá nhân trong hồ sơ.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/(tabs)/profile/edit"),
          },
        ],
      );
      return;
    }

    const v = vehicle.trim();
    const area = serviceArea.trim();
    if (v.length < 2) {
      Alert.alert("Thiếu thông tin", "Nhập phương tiện / cách di chuyển khi thu gom.");
      return;
    }
    if (area.length < 5 || !serviceGeo) {
      Alert.alert(
        "Thiếu khu vực",
        "Hãy chọn khu vực phục vụ trên bản đồ.",
      );
      return;
    }
    if (!selectedIds.length) {
      Alert.alert("Chọn loại rác", "Chọn ít nhất một loại rác bạn có thể thu gom.");
      return;
    }

    setSubmitting(true);
    try {
      await submitCollectorRequest({
        vehicleType: v,
        serviceArea: area,
        serviceLat: serviceGeo.latitude,
        serviceLng: serviceGeo.longitude,
        serviceDiameterKm: serviceGeo.diameterKm,
        acceptedCategoryIds: selectedIds,
        notes: notes.trim(),
      });
      await refreshProfile();
      Alert.alert("Đã gửi đơn", "Ban quản trị sẽ xem xét sớm nhất có thể.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: unknown) {
      const msg =
        e &&
        typeof e === "object" &&
        "response" in e &&
        typeof (e as { response?: { data?: { message?: string } } }).response?.data?.message ===
          "string"
          ? String((e as { response: { data: { message: string } } }).response.data.message)
          : e instanceof Error
            ? e.message
            : "Không gửi được đơn";
      Alert.alert("Lỗi", msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authChecked) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <ActivityIndicator color="#0A704F" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <View style={styles.headRow}>
          <Pressable
            style={styles.backCircle}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")
            }
          >
            <Ionicons name="chevron-back" size={22} color="#111827" />
          </Pressable>
          <Text style={styles.headTitle}>Đăng ký thu gom</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <Image
              source={require("@/assets/images/logo-ecosort.jpg")}
              style={styles.heroLogo}
            />
            <Text style={styles.heroTitle}>
              Trở thành người thu gom{" "}
              <Ionicons name="bicycle" size={16} color={COLLECTION.green} />
            </Text>
            <Text style={styles.heroText}>
              Nhận đơn gần nhà, thu phế liệu tận nơi và tăng thu nhập xanh cùng cộng đồng EcoSort.
            </Text>
          </View>

          <View style={styles.perkRow}>
            <View style={styles.perk}>
              <View style={[styles.perkIcon, { backgroundColor: "#E4F2E8" }]}>
                <Ionicons name="map-outline" size={18} color={COLLECTION.green} />
              </View>
              <Text style={styles.perkTitle}>Đơn quanh bạn</Text>
              <Text style={styles.perkText}>Xem yêu cầu trên bản đồ</Text>
            </View>
            <View style={styles.perk}>
              <View style={[styles.perkIcon, { backgroundColor: "#FFF7ED" }]}>
                <Ionicons name="cash-outline" size={18} color="#B45309" />
              </View>
              <Text style={styles.perkTitle}>Thu nhập rõ</Text>
              <Text style={styles.perkText}>Giá phế liệu tham khảo</Text>
            </View>
            <View style={styles.perk}>
              <View style={[styles.perkIcon, { backgroundColor: "#EFF6FF" }]}>
                <Ionicons name="people-outline" size={18} color="#1D4ED8" />
              </View>
              <Text style={styles.perkTitle}>Kết nối</Text>
              <Text style={styles.perkText}>Người dân xác nhận đơn</Text>
            </View>
          </View>

          {banner ? (
            <View style={[styles.banner, { backgroundColor: banner.tone }]}>
              <Ionicons name={banner.icon} size={24} color={banner.border} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.bannerTitle, { color: banner.border }]}>
                  {banner.title}
                </Text>
                <Text style={styles.bannerSub}>{banner.text}</Text>
              </View>
            </View>
          ) : null}

          {collectorStatus === "rejected" &&
          (profile.collectorRejectionReason || lastAppNote) ? (
            <View style={styles.rejectBox}>
              <Text style={styles.rejectLabel}>Lý do từ chối:</Text>
              <Text style={styles.rejectBody}>
                {profile.collectorRejectionReason || lastAppNote}
              </Text>
            </View>
          ) : null}

          {collectorStatus !== "approved" && collectorStatus !== "pending" ? (
            <>
              <View style={styles.personalCard}>
                <View style={styles.personalHeading}>
                  <Ionicons name="person-circle-outline" size={22} color="#0A704F" />
                  <Text style={styles.personalTitle}>Thông tin cá nhân từ hồ sơ</Text>
                </View>
                <View style={styles.personalRow}>
                  <Text style={styles.personalLabel}>Họ và tên</Text>
                  <Text style={styles.personalValue}>
                    {profile.fullName || "Chưa cập nhật"}
                  </Text>
                </View>
                <View style={styles.personalRow}>
                  <Text style={styles.personalLabel}>Số điện thoại</Text>
                  <Text style={styles.personalValue}>
                    {profile.phone || "Chưa cập nhật"}
                  </Text>
                </View>
                <View style={styles.personalRow}>
                  <Text style={styles.personalLabel}>Email</Text>
                  <Text style={styles.personalValue}>
                    {profile.email || "Chưa cập nhật"}
                  </Text>
                </View>
                <Text style={styles.personalHint}>
                  Thông tin này sẽ được gửi cùng hồ sơ đăng ký; bạn có thể cập
                  nhật trong Hồ sơ cá nhân.
                </Text>
              </View>

              <Text style={styles.label}>Khu vực đăng ký thu gom</Text>
              <ServiceAreaMapPicker
                onPicked={(pick) => {
                  setServiceArea(pick.description);
                  setServiceGeo({
                    latitude: pick.latitude,
                    longitude: pick.longitude,
                    diameterKm: pick.diameterKm,
                  });
                }}
              />
              <Text style={styles.label}>Mô tả khu vực</Text>
              <TextInput
                value={serviceArea}
                onChangeText={setServiceArea}
                placeholder="Mô tả thêm khu vực bạn có thể phục vụ"
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.inputMulti]}
                multiline
              />

              <Text style={styles.label}>Loại vật liệu có thể thu gom</Text>
              <View style={styles.pickerCard}>
                <Pressable
                  style={styles.pickerHead}
                  onPress={() => setPickerOpen((open) => !open)}
                >
                  <View style={styles.pickerCopy}>
                    <Text style={styles.pickerTitle}>
                      Chọn loại rác bạn có thể thu gom
                    </Text>
                    <Text style={styles.pickerSummary} numberOfLines={2}>
                      {selectedMaterials.length
                        ? `Đã chọn ${selectedMaterials.length}: ${selectedMaterials
                            .map((item) => item.name)
                            .join(", ")}`
                        : "Bấm để chọn một hoặc nhiều loại"}
                    </Text>
                  </View>
                  <Ionicons
                    name={pickerOpen ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#64748B"
                  />
                </Pressable>
                {pickerOpen ? (
                  loadingCats ? (
                    <ActivityIndicator style={{ marginVertical: 16 }} />
                  ) : materials.length === 0 ? (
                    <Text style={styles.pickerEmpty}>
                      Chưa có loại rác nào trong phạm vi mua bán.
                    </Text>
                  ) : (
                    <View style={styles.pickerBody}>
                      <Pressable onPress={toggleAllMaterials}>
                        <Text style={styles.pickerAll}>
                          {selectedIds.length === materials.length
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </Text>
                      </Pressable>
                      {materialGroups.map(([group, items]) => (
                        <View key={group}>
                          <Text style={styles.pickerGroup}>{group}</Text>
                          {items.map((item) => {
                            const selected = selectedIds.includes(item.id);
                            return (
                              <Pressable
                                key={item.id}
                                style={styles.checkRow}
                                onPress={() => toggleCategory(item.id)}
                              >
                                <Ionicons
                                  name={selected ? "checkbox" : "square-outline"}
                                  size={22}
                                  color={selected ? "#0A704F" : "#94A3B8"}
                                />
                                <Text style={styles.checkText}>{item.name}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  )
                ) : null}
              </View>

              <Text style={styles.label}>Phương tiện thu gom</Text>
              <TextInput
                value={vehicle}
                onChangeText={setVehicle}
                placeholder="Ví dụ: xe máy, xe đạp điện..."
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.label}>Ghi chú (tuỳ chọn)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Kinh nghiệm, giờ rảnh, v.v."
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.inputMulti]}
                multiline
              />

              <View style={styles.packageCard}>
                <View style={styles.packageHeading}>
                  <View style={styles.packageIcon}>
                    <Ionicons name="leaf-outline" size={20} color="#0A704F" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.packageTitle}>Gói dịch vụ Người thu gom</Text>
                    <Text style={styles.packageSubtitle}>
                      Tháng đầu tiên miễn phí · Sau đó 29.000 VNĐ/tháng
                    </Text>
                  </View>
                </View>
                <View style={styles.trialNotice}>
                  <Ionicons name="alert-circle" size={20} color="#B45309" />
                  <Text style={styles.trialNoticeText}>
                    Bạn được sử dụng miễn phí trong tháng đầu tiên kể từ ngày tài
                    khoản người thu gom được Admin phê duyệt và kích hoạt. Sau
                    thời gian dùng thử, phí dịch vụ là 29.000 VNĐ/tháng. Bạn có
                    thể gia hạn trong mục Quản lý gói dịch vụ.
                  </Text>
                </View>
                <Text style={styles.packageSectionTitle}>Quyền lợi khi tham gia</Text>
                {[
                  "Đăng và quản lý bài thu gom.",
                  "Tiếp cận bài đăng và nhận yêu cầu thu gom.",
                  "Chat với người bán và quản lý giao dịch.",
                ].map((benefit) => (
                  <View key={benefit} style={styles.packagePerk}>
                    <Text style={styles.packageBullet}>•</Text>
                    <Text style={styles.packagePerkText}>{benefit}</Text>
                  </View>
                ))}
                <Text style={styles.packagePeriod}>
                  Thời hạn dùng thử: 01 tháng theo lịch. Ngày bắt đầu tính từ
                  lúc Admin phê duyệt; ngày bắt đầu và kết thúc sẽ được cập
                  nhật tự động trong mục Quản lý gói dịch vụ.
                </Text>
                <Text style={styles.responsibilityNote}>
                  Hãy là người thu gom có trách nhiệm: đúng hẹn, trung thực,
                  tôn trọng người bán và thực hiện đúng cam kết thu gom.
                </Text>
              </View>

              <Pressable
                style={[styles.cta, submitting && styles.ctaDisabled]}
                onPress={() => void onSubmit()}
                disabled={submitting}
              >
                <Text style={styles.ctaText}>Gửi đơn đăng ký</Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  flex: {
    flex: 1,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 18,
    alignItems: "center",
    marginBottom: 14,
  },
  heroLogo: {
    width: 88,
    height: 88,
    borderRadius: 20,
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    textAlign: "center",
  },
  heroText: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
    color: COLLECTION.muted,
    textAlign: "center",
  },
  perkRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  perk: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 10,
    alignItems: "center",
  },
  perkIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  perkTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    textAlign: "center",
  },
  perkText: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 15,
    color: COLLECTION.muted,
    textAlign: "center",
  },
  intro: {
    fontSize: 14,
    color: "#64748B",
    lineHeight: 20,
    marginBottom: 16,
  },
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  bannerSub: {
    fontSize: 13,
    color: "#57534E",
    marginTop: 4,
    lineHeight: 18,
  },
  rejectBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  rejectLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#991B1B",
  },
  rejectBody: {
    fontSize: 14,
    color: "#450A0A",
    marginTop: 6,
    lineHeight: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    fontSize: 15,
    color: "#0F172A",
  },
  inputMulti: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  hintMuted: {
    color: "#94A3B8",
    fontSize: 13,
    marginBottom: 8,
  },
  pickerCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  pickerHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerCopy: {
    flex: 1,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  pickerSummary: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: "#64748B",
  },
  pickerBody: {
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  pickerAll: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: "700",
    color: "#0A704F",
  },
  pickerGroup: {
    marginTop: 12,
    marginBottom: 2,
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },
  pickerEmpty: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    fontSize: 13,
    color: "#94A3B8",
  },
  personalCard: {
    marginTop: 18,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  personalHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  personalTitle: {
    color: "#14532D",
    fontSize: 15,
    fontWeight: "800",
  },
  personalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  personalLabel: {
    color: "#64748B",
    fontSize: 13,
  },
  personalValue: {
    flex: 1,
    color: "#0F172A",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
  },
  personalHint: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 9,
  },
  packageCard: {
    marginTop: 22,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    backgroundColor: "#F0FDF4",
  },
  packageHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  packageIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  packageTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#14532D",
  },
  packageSubtitle: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    color: "#166534",
  },
  trialNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginTop: 15,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FCD34D",
    backgroundColor: "#FFFBEB",
  },
  trialNoticeText: {
    flex: 1,
    color: "#78350F",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  packageSectionTitle: {
    marginTop: 16,
    marginBottom: 7,
    color: "#14532D",
    fontSize: 13,
    fontWeight: "800",
  },
  packagePerk: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 5,
  },
  packageBullet: {
    color: "#0A704F",
    fontSize: 17,
    lineHeight: 20,
    fontWeight: "800",
  },
  packagePeriod: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#BBF7D0",
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
  },
  responsibilityNote: {
    marginTop: 10,
    color: "#166534",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700",
  },
  packagePerkText: {
    flex: 1,
    color: "#334155",
    fontSize: 13,
    lineHeight: 19,
  },
  packageNotice: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#BBF7D0",
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  checkText: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
  },
  cta: {
    marginTop: 28,
    backgroundColor: "#0A704F",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  ctaDisabled: {
    opacity: 0.65,
  },
  ctaText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
});
