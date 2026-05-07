import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

import api from "@/constants/api";
import { useProfileContext } from "@/contexts/profile-context";
import {
  getMyCollectorApplication,
  submitCollectorRequest,
} from "@/services/collector.service";
import { getToken } from "@/utils/storage";

type WasteCategory = { id: number; name: string };

export default function CollectorRegisterScreen() {
  const router = useRouter();
  const { profile, refreshProfile } = useProfileContext();
  const [authChecked, setAuthChecked] = useState(false);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [vehicle, setVehicle] = useState("");
  const [serviceArea, setServiceArea] = useState("");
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
        const res = await api.get<{ data?: WasteCategory[]; success?: boolean }>(
          "/waste/categories",
        );
        const raw = res.data?.data;
        const list = Array.isArray(raw)
          ? raw.map((c: { id: number; name: string }) => ({ id: c.id, name: c.name }))
          : [];
        if (alive) setCategories(list);
      } catch {
        if (alive) setCategories([]);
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

  const toggleCategory = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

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

    const v = vehicle.trim();
    const area = serviceArea.trim();
    if (v.length < 2) {
      Alert.alert("Thiếu thông tin", "Nhập phương tiện / cách di chuyển khi thu gom.");
      return;
    }
    if (area.length < 5) {
      Alert.alert("Thiếu thông tin", "Nhập khu vực bạn có thể phục vụ (ít nhất 5 ký tự).");
      return;
    }
    if (!selectedIds.length) {
      Alert.alert("Chọn loại rác", "Chọn ít nhất một nhóm rác bạn có thể thu gom.");
      return;
    }

    setSubmitting(true);
    try {
      await submitCollectorRequest({
        vehicleType: v,
        serviceArea: area,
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
          <Text style={styles.intro}>
            Gửi đơn để trở thành người thu gom rác tái chế. Admin duyệt sau khi xem xét.
          </Text>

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
              <Text style={styles.label}>Phương tiện / cách đi</Text>
              <TextInput
                value={vehicle}
                onChangeText={setVehicle}
                placeholder="Ví dụ: xe máy, xe đạp điện..."
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.label}>Khu vực phục vụ</Text>
              <TextInput
                value={serviceArea}
                onChangeText={setServiceArea}
                placeholder="VD: các phường quanh Ngũ Hành Sơn, trong bán kính 5km..."
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.inputMulti]}
                multiline
              />

              <Text style={styles.label}>Loại rác có thể thu gom (chọn một hoặc nhiều)</Text>
              {loadingCats ? (
                <ActivityIndicator style={{ marginVertical: 16 }} />
              ) : categories.length === 0 ? (
                <Text style={styles.hintMuted}>
                  Không tải được danh mục — kiểm tra backend và bảng waste_categories.
                </Text>
              ) : (
                <View style={styles.chipsWrap}>
                  {categories.map((c) => {
                    const selected = selectedIds.includes(c.id);
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => toggleCategory(c.id)}
                        style={[styles.chip, selected && styles.chipSelected]}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Text style={styles.label}>Ghi chú (tuỳ chọn)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Kinh nghiệm, giờ rảnh, v.v."
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.inputMulti]}
                multiline
              />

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
    backgroundColor: "#F3F4F6",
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
    paddingHorizontal: 16,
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
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  chipSelected: {
    backgroundColor: "#E8F8EF",
    borderColor: "#0A704F",
  },
  chipText: {
    fontSize: 13,
    color: "#475569",
  },
  chipTextSelected: {
    fontWeight: "600",
    color: "#0A704F",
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
