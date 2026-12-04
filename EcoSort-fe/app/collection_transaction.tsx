import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { showAppDialog } from "@/components/ui/AppDialog";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLLECTION } from "@/styles/collection.theme";
import { useCollectorShareStatus, useSharingPostIds } from "@/hooks/useShareCollectorLocations";
import { stopCollectorShare } from "@/services/collector_location_share";
import {
  collectorCancelTransaction,
  collectorCompletePost,
  getCollectionPostById,
} from "@/services/collection_post.service";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "@/services/scrap_material.service";

type WeightUnit = "kg" | "ta" | "tan";
type WeighLine = {
  key: string;
  materialId: number | null;
  unit: WeightUnit;
  weightText: string;
  /** Khối lượng gốc theo kí. Ô nhập mặc định luôn là số kí. */
  kgText: string;
  priceText: string;
};

const KG_PER_UNIT: Record<WeightUnit, number> = { kg: 1, ta: 100, tan: 1000 };
const UNIT_LABEL: Record<WeightUnit, string> = {
  kg: "kí",
  ta: "tạ",
  tan: "tấn",
};
const UNIT_OPTIONS: { unit: WeightUnit; hint: string }[] = [
  { unit: "kg", hint: "1 kí = 1 kg" },
  { unit: "ta", hint: "1 tạ = 100 kí" },
  { unit: "tan", hint: "1 tấn = 1.000 kí" },
];

const formatMoney = (value: number) =>
  `${Math.round(value).toLocaleString("vi-VN")}đ`;

const formatWeight = (value: number) =>
  value.toLocaleString("vi-VN", { maximumFractionDigits: 3 });

const parseNumber = (text: string) => {
  const raw = String(text).trim();
  if (!raw) return null;
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) ? value : null;
};

const formatInputNumber = (value: number) => {
  const rounded = Math.round(value * 1000) / 1000;
  return String(rounded).replace(".", ",");
};

function priceBounds(material: ScrapMaterialPrice) {
  const min = Number(material.min_price);
  const max = Number(material.max_price);
  const hasMin = Number.isFinite(min) && min > 0;
  const hasMax = Number.isFinite(max) && max > 0;
  if (!hasMin && !hasMax) return null;
  return {
    min: hasMin ? min : 0,
    max: hasMax ? max : Number.POSITIVE_INFINITY,
  };
}

function priceCaption(material: ScrapMaterialPrice) {
  const bounds = priceBounds(material);
  if (!bounds) return "Admin chưa quy định khoảng giá";
  const minText = formatMoney(bounds.min);
  if (!Number.isFinite(bounds.max)) return `Từ ${minText}/kg`;
  const maxText = formatMoney(bounds.max);
  if (bounds.min <= 0) return `Đến ${maxText}/kg`;
  if (bounds.min === bounds.max) return `${minText}/kg`;
  return `${minText} – ${maxText}/kg`;
}

function lineAmount(line: WeighLine, catalog: ScrapMaterialPrice[]) {
  const material = catalog.find((item) => item.id === line.materialId);
  const bounds = material ? priceBounds(material) : null;
  const weight = parseNumber(line.unit === "kg" ? line.kgText || line.weightText : line.weightText);
  const priceVnd = parseNumber(line.priceText);
  if (
    !material ||
    !bounds ||
    weight == null ||
    weight <= 0 ||
    priceVnd == null ||
    priceVnd <= 0
  ) {
    return null;
  }
  if (priceVnd < bounds.min || priceVnd > bounds.max) return null;
  const kg = weight * KG_PER_UNIT[line.unit];
  return {
    material,
    weight,
    unit: line.unit,
    priceVnd,
    amount: kg * priceVnd,
  };
}

const newLine = (): WeighLine => ({
  key: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  materialId: null,
  unit: "kg",
  weightText: "",
  kgText: "",
  priceText: "",
});

export default function CollectionTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;

  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<any>(null);
  const [catalog, setCatalog] = useState<ScrapMaterialPrice[]>([]);
  const [lines, setLines] = useState<WeighLine[]>([newLine()]);
  const [picker, setPicker] = useState<
    { key: string; kind: "material" | "unit" } | null
  >(null);
  const [weightPhoto, setWeightPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const shareStatus = useCollectorShareStatus();
  const sharingPostIds = useSharingPostIds();
  const sharingThis = !!postId && sharingPostIds.includes(postId);

  useEffect(() => {
    if (!postId) {
      setLoading(false);
      return;
    }
    let active = true;
    Promise.all([getCollectionPostById(postId), getScrapMaterialPrices()])
      .then(([postData, prices]) => {
        if (!active) return;
        setPost(postData);
        setCatalog(prices);
      })
      .catch(() => {
        if (active) showAppDialog("Lỗi", "Không tải được chi tiết giao dịch.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const calculated = useMemo(
    () =>
      lines
        .map((line) => lineAmount(line, catalog))
        .filter((item): item is NonNullable<ReturnType<typeof lineAmount>> => !!item),
    [catalog, lines],
  );
  const total = calculated.reduce((sum, item) => sum + item.amount, 0);
  const summary = calculated
    .map(
      (item) =>
        `${formatWeight(item.weight)} ${UNIT_LABEL[item.unit]} ${item.material.name} ${formatMoney(item.amount)}`,
    )
    .join(" + ");

  const updateLine = (key: string, patch: Partial<WeighLine>) => {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  };

  const changeUnit = (key: string, next: WeightUnit) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.key !== key || line.unit === next) return line;
        const kg = parseNumber(line.kgText);
        if (kg == null) return { ...line, unit: next };
        return {
          ...line,
          unit: next,
          kgText: formatInputNumber(kg),
          weightText:
            next === "kg" ? formatInputNumber(kg) : formatInputNumber(kg / KG_PER_UNIT[next]),
        };
      }),
    );
  };

  const pickProof = () => {
    showAppDialog("Ảnh minh chứng", "Chụp hoặc chọn ảnh minh chứng giao dịch đúng quy định giữa hai bên.", [
      { text: "Chụp ảnh", onPress: () => void capture(true) },
      { text: "Chọn từ thư viện", onPress: () => void capture(false) },
      { text: "Đóng", style: "cancel" },
    ]);
  };

  const capture = async (camera: boolean) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAppDialog("Cần quyền", "Hãy cho phép máy ảnh hoặc thư viện ảnh.");
      return;
    }
    const result = camera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
        });
    if (result.canceled || !result.assets[0]?.uri) return;
    setWeightPhoto(result.assets[0].uri);
  };

  const finishTransaction = async () => {
    if (!postId || saving) return;
    const started = lines.filter(
      (line) => line.materialId || line.weightText.trim() || line.priceText.trim(),
    );
    const hasInvalid = started.some((line) => !lineAmount(line, catalog));
    if (!calculated.length || hasInvalid) {
      showAppDialog(
        "Chưa tính được",
        "Mỗi dòng cần chọn loại phế liệu, nhập số cân và giá đồng/kg nằm trong khoảng admin quy định.",
      );
      return;
    }
    if (!weightPhoto) {
      showAppDialog(
        "Thiếu ảnh minh chứng",
        "Bạn chưa có ảnh minh chứng giao dịch. Hãy chụp hoặc chọn ảnh.",
      );
      return;
    }
    try {
      setSaving(true);
      await collectorCompletePost(postId, {
        lines: calculated.map((item) => ({
          materialId: item.material.id,
          unit: item.unit,
          weight: item.weight,
          price: item.priceVnd,
        })),
        imageUri: weightPhoto,
      });
      await stopCollectorShare(postId);
      showAppDialog(
        "Đã giao dịch",
        "Đơn đã hoàn tất. Người dân xem lại biên lai trong mục đơn đã hoàn tất.",
      );
      router.back();
    } catch (err: any) {
      showAppDialog(
        "Không hoàn tất được",
        err?.response?.data?.message || "Không cập nhật được giao dịch.",
      );
    } finally {
      setSaving(false);
    }
  };

  const submitCancel = async () => {
    const reason = cancelReason.trim();
    if (!postId || !reason) {
      showAppDialog("Thiếu lý do", "Hãy nhập lý do hủy giao dịch trước khi xác nhận.");
      return;
    }
    try {
      setSaving(true);
      await collectorCancelTransaction(postId, reason);
      await stopCollectorShare(postId);
      setCancelOpen(false);
      showAppDialog("Đã hủy giao dịch", "Đơn được chuyển vào mục Đã hủy.");
      router.back();
    } catch (err: any) {
      showAppDialog(
        "Không hủy được",
        err?.response?.data?.message || "Không hủy được giao dịch.",
      );
    } finally {
      setSaving(false);
    }
  };

  const openMaps = () => {
    const address = String(post?.address || "").trim();
    if (!address) return;
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    );
  };

  const callCustomer = () => {
    const phone = String(post?.contact_phone || "").trim();
    if (!phone) {
      showAppDialog("Không có số", "Người dân chưa để số điện thoại.");
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const activeLine = lines.find((line) => line.key === picker?.key);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={COLLECTION.green} size="large" />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.missing}>Không tìm thấy đơn giao dịch.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Giao dịch</Text>
        <Pressable onPress={() => setMenuOpen(true)} style={styles.iconBtn}>
          <Ionicons name="ellipsis-horizontal" size={20} color={COLLECTION.greenDark} />
        </Pressable>
      </View>
      {sharingThis && shareStatus === "on" ? (
        <View style={styles.shareBanner}>
          <Ionicons name="navigate" size={16} color={COLLECTION.green} />
          <Text style={styles.shareText}>
            Đang chia sẻ vị trí. Chỉ dừng khi bấm Đã giao dịch.
          </Text>
        </View>
      ) : null}
      {sharingThis && shareStatus === "foreground" ? (
        <View style={styles.shareBanner}>
          <Text style={styles.shareWarn}>
            Đang chia sẻ khi app mở. Hãy cho phép vị trí mọi lúc để tiếp tục khi thoát app.
          </Text>
        </View>
      ) : null}
      {sharingThis && shareStatus === "error" ? (
        <View style={styles.shareBanner}>
          <Text style={styles.shareWarn}>
            Chưa gửi được vị trí. Khởi động lại server rồi mở lại đơn này.
          </Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.infoCard}>
            <Text style={styles.cardTitle}>Thông tin đơn</Text>
            <Text style={styles.orderTitle}>{post.title || "Đơn thu gom"}</Text>
            <InfoLine label="Khách hàng" value={post.full_name || "Người dân"} />
            <Pressable onPress={callCustomer}>
              <InfoLine
                label="Số điện thoại"
                value={post.contact_phone || "Không có"}
                accent
              />
            </Pressable>
            <InfoLine label="Địa chỉ" value={post.address || "—"} />
            {!!post.address && (
              <Pressable style={styles.mapLink} onPress={openMaps}>
                <Ionicons name="navigate" size={16} color={COLLECTION.info} />
                <Text style={styles.mapLinkText}>Xem chỉ đường</Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.sectionTitle}>Cân và tính giá</Text>
          {lines.map((line, index) => {
            const material = catalog.find((item) => item.id === line.materialId);
            const bounds = material ? priceBounds(material) : null;
            const price = parseNumber(line.priceText);
            const hasPriceInput = line.priceText.trim().length > 0;
            const priceValid =
              hasPriceInput &&
              bounds != null &&
              price != null &&
              price >= bounds.min &&
              price <= bounds.max;
            const priceInvalid =
              hasPriceInput && bounds != null && !priceValid;
            const amount = lineAmount(line, catalog);
            return (
              <View key={line.key} style={styles.section}>
                <View style={styles.lineHead}>
                  <Text style={styles.lineIndex}>Loại {index + 1}</Text>
                  {lines.length > 1 ? (
                    <Pressable
                      onPress={() =>
                        setLines((prev) => prev.filter((item) => item.key !== line.key))
                      }
                    >
                      <Ionicons name="trash-outline" size={18} color={COLLECTION.danger} />
                    </Pressable>
                  ) : null}
                </View>

                <Text style={styles.fieldLabel}>Loại phế liệu</Text>
                <Pressable
                  style={styles.dropdown}
                  onPress={() => setPicker({ key: line.key, kind: "material" })}
                >
                  <Text
                    style={[styles.dropdownText, !material && styles.placeholder]}
                    numberOfLines={1}
                  >
                    {material?.name || "Chọn loại phế liệu"}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={COLLECTION.muted} />
                </Pressable>

                <Text style={styles.fieldLabel}>Số cân ({UNIT_LABEL[line.unit]})</Text>
                <View style={styles.weightRow}>
                  <TextInput
                    value={line.weightText}
                    onChangeText={(value) => {
                      const amount = parseNumber(value);
                      const kg =
                        amount == null
                          ? ""
                          : formatInputNumber(amount * KG_PER_UNIT[line.unit]);
                      updateLine(line.key, { weightText: value, kgText: kg });
                    }}
                    keyboardType="decimal-pad"
                    placeholder={
                      line.unit === "kg"
                        ? "Nhập số kí lô gam"
                        : `Nhập số ${UNIT_LABEL[line.unit]}`
                    }
                    placeholderTextColor={COLLECTION.soft}
                    style={[styles.weightInput, styles.weightField]}
                  />
                  <Pressable
                    style={styles.unitBtn}
                    onPress={() => setPicker({ key: line.key, kind: "unit" })}
                  >
                    <Text style={styles.unitBtnLabel}>Đổi đơn vị tính</Text>
                  </Pressable>
                </View>

                {!material ? (
                  <Text style={styles.askPick}>
                    Vui lòng chọn loại phế liệu muốn tính.
                  </Text>
                ) : (
                  <>
                    <Text style={styles.fieldLabel}>Giá thương lượng</Text>
                    <Text style={styles.rangeText}>
                      Khoảng admin: {priceCaption(material)}
                    </Text>
                    <TextInput
                      value={line.priceText}
                      onChangeText={(value) => updateLine(line.key, { priceText: value })}
                      keyboardType="decimal-pad"
                      placeholder="Nhập giá đồng/kg"
                      placeholderTextColor={COLLECTION.soft}
                      style={[styles.weightInput, priceInvalid && styles.inputBad]}
                    />
                    {priceInvalid ? (
                      <Text style={styles.priceError}>
                        Giá vượt khoảng admin. Nhập lại trong khoảng{" "}
                        {priceCaption(material)}.
                      </Text>
                    ) : priceValid ? (
                      <View style={styles.validBlock}>
                        <View style={styles.validRow}>
                          <Ionicons
                            name="checkmark-circle"
                            size={16}
                            color={COLLECTION.green}
                          />
                          <Text style={styles.validText}>Giá hợp lệ</Text>
                        </View>
                        {amount ? (
                          <View style={styles.linePrice}>
                            <Text style={styles.linePriceLabel}>
                              {formatMoney(amount.priceVnd)}/kg
                            </Text>
                            <Text style={styles.linePriceValue}>
                              {formatMoney(amount.amount)}
                            </Text>
                          </View>
                        ) : (
                          <Text style={styles.rangeText}>Nhập số cân để tính tiền.</Text>
                        )}
                      </View>
                    ) : null}
                  </>
                )}
              </View>
            );
          })}

          <Pressable
            style={styles.addBtn}
            onPress={() => setLines((prev) => [...prev, newLine()])}
          >
            <Ionicons name="add" size={20} color={COLLECTION.green} />
            <Text style={styles.addText}>Thêm loại phế liệu</Text>
          </Pressable>

          <View style={styles.priceCard}>
            <Text style={styles.totalLabel}>Tổng tiền trả khách</Text>
            <Text style={styles.totalValue}>
              {calculated.length ? formatMoney(total) : "0đ"}
            </Text>
            <Text style={styles.summary}>
              {calculated.length
                ? summary
                : "Chưa có loại phế liệu nào được tính."}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Ảnh minh chứng giao dịch</Text>
          <PhotoSlot title="Minh chứng giao dịch" uri={weightPhoto} onPress={pickProof} />
          <Text style={styles.hint}>
            Ảnh xác nhận hai bên đã giao dịch trung thực, đúng quy định.
          </Text>

          <Pressable
            style={[styles.finishBtn, saving && { opacity: 0.7 }]}
            onPress={finishTransaction}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.finishText}>Đã giao dịch</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={picker != null} transparent animationType="slide">
        <Pressable style={styles.backdrop} onPress={() => setPicker(null)}>
          <Pressable style={styles.pickerCard} onPress={() => {}}>
            <Text style={styles.reasonTitle}>
              {picker?.kind === "unit" ? "Đổi đơn vị tính" : "Loại phế liệu"}
            </Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {picker?.kind === "unit"
                ? UNIT_OPTIONS.map((option) => (
                    <Pressable
                      key={option.unit}
                      style={styles.pickerItem}
                      onPress={() => {
                        if (activeLine) changeUnit(activeLine.key, option.unit);
                        setPicker(null);
                      }}
                    >
                      <Text style={styles.dropdownText}>
                        {UNIT_LABEL[option.unit]}
                      </Text>
                      <Text style={styles.pickerPrice}>{option.hint}</Text>
                    </Pressable>
                  ))
                : catalog.map((material) => (
                    <Pressable
                      key={material.id}
                      style={styles.pickerItem}
                      onPress={() => {
                        if (activeLine) {
                          updateLine(activeLine.key, { materialId: material.id });
                        }
                        setPicker(null);
                      }}
                    >
                      <Text style={styles.dropdownText}>{material.name}</Text>
                      <Text style={styles.pickerPrice}>{priceCaption(material)}</Text>
                    </Pressable>
                  ))}
              {picker?.kind === "material" && catalog.length === 0 ? (
                <Text style={styles.askPick}>Chưa có loại phế liệu đã định giá.</Text>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={menuOpen} transparent animationType="fade">
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View style={styles.menuCard}>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuOpen(false);
                setCancelOpen(true);
              }}
            >
              <Ionicons name="close-circle-outline" size={18} color={COLLECTION.danger} />
              <Text style={styles.menuText}>Hủy giao dịch</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={cancelOpen} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.reasonCard}>
            <Text style={styles.reasonTitle}>Hủy giao dịch</Text>
            <Text style={styles.hint}>
              Nhập lý do, ví dụ khách không đồng ý giá. Đơn sẽ chuyển sang Đã hủy.
            </Text>
            <TextInput
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="Lý do hủy"
              placeholderTextColor={COLLECTION.soft}
              style={styles.reasonInput}
              multiline
            />
            <View style={styles.reasonActions}>
              <Pressable style={styles.ghostBtn} onPress={() => setCancelOpen(false)}>
                <Text style={styles.ghostText}>Đóng</Text>
              </Pressable>
              <Pressable style={styles.dangerBtn} onPress={submitCancel} disabled={saving}>
                <Text style={styles.finishText}>Hủy giao dịch</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function InfoLine({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <View style={styles.infoLine}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, accent && { color: COLLECTION.info }]}>
        {value}
      </Text>
    </View>
  );
}

function PhotoSlot({
  title,
  uri,
  onPress,
}: {
  title: string;
  uri: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.photoSlot} onPress={onPress}>
      {uri ? (
        <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={styles.photoEmpty}>
          <Ionicons name="camera-outline" size={28} color={COLLECTION.green} />
          <Text style={styles.photoTitle}>{title}</Text>
        </View>
      )}
      {uri ? (
        <View style={styles.photoOverlay}>
          <Ionicons name="camera-outline" size={14} color="#fff" />
          <Text style={styles.photoOverlayText}>Đổi ảnh</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  missing: { color: COLLECTION.muted, fontSize: 14 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  shareBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
  },
  shareText: { flex: 1, color: COLLECTION.greenDark, fontSize: 13, fontWeight: "700" },
  shareWarn: { flex: 1, color: "#92400E", fontSize: 13, fontWeight: "700" },
  content: { padding: 16, paddingBottom: 36, gap: 12 },
  infoCard: {
    backgroundColor: "#F3FBF6",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#CDEBD8",
    padding: 14,
    gap: 8,
  },
  cardTitle: { color: COLLECTION.green, fontWeight: "800", fontSize: 14 },
  orderTitle: { color: COLLECTION.text, fontWeight: "800", fontSize: 16 },
  infoLine: { gap: 2 },
  infoLabel: { color: COLLECTION.muted, fontSize: 12 },
  infoValue: { color: COLLECTION.text, fontSize: 14, fontWeight: "600" },
  mapLink: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  mapLinkText: { color: COLLECTION.info, fontWeight: "700" },
  sectionTitle: { color: COLLECTION.greenDark, fontWeight: "800", fontSize: 15 },
  section: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    gap: 8,
  },
  lineHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lineIndex: { color: COLLECTION.green, fontWeight: "800" },
  fieldLabel: { color: COLLECTION.muted, fontSize: 12, fontWeight: "700" },
  dropdown: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FAFCFB",
  },
  dropdownText: { color: COLLECTION.text, fontWeight: "700", flexShrink: 1 },
  placeholder: { color: COLLECTION.soft, fontWeight: "600" },
  weightRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  weightField: { flex: 1 },
  weightInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    color: COLLECTION.text,
    fontSize: 16,
  },
  inputBad: { borderColor: COLLECTION.danger, backgroundColor: "#FFF5F5" },
  unitBtn: {
    minHeight: 46,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
  },
  unitBtnLabel: { color: COLLECTION.green, fontWeight: "800", fontSize: 12 },
  rangeText: { color: COLLECTION.muted, fontSize: 12, lineHeight: 18 },
  priceError: { color: COLLECTION.danger, fontSize: 13, fontWeight: "700" },
  validBlock: { gap: 6 },
  validRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  validText: { color: COLLECTION.green, fontWeight: "800", fontSize: 13 },
  askPick: { color: "#9A3412", fontSize: 13, fontWeight: "600" },
  linePrice: {
    marginTop: 4,
    backgroundColor: COLLECTION.greenPale,
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  linePriceLabel: { color: COLLECTION.greenDark, fontWeight: "700", flex: 1 },
  linePriceValue: { color: COLLECTION.green, fontWeight: "800", fontSize: 16 },
  addBtn: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: "#F3FBF6",
  },
  addText: { color: COLLECTION.green, fontWeight: "800" },
  priceCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    gap: 4,
  },
  totalLabel: { color: COLLECTION.muted, fontSize: 12 },
  totalValue: { color: COLLECTION.danger, fontSize: 26, fontWeight: "800" },
  summary: { color: COLLECTION.muted, fontSize: 12, lineHeight: 18 },
  photoSlot: {
    height: 200,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D7E5DC",
    backgroundColor: "#F3FBF6",
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  photoEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  photoTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLLECTION.greenDark,
  },
  photoOverlay: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(8, 118, 83, 0.88)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoOverlayText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },
  finishBtn: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: COLLECTION.greenDark,
    alignItems: "center",
    justifyContent: "center",
  },
  finishText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  hint: { color: COLLECTION.muted, fontSize: 12, lineHeight: 18 },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.35)",
    justifyContent: "flex-end",
  },
  menuCard: {
    margin: 16,
    marginBottom: 28,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 8,
  },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14 },
  menuText: { color: COLLECTION.danger, fontWeight: "800", fontSize: 15 },
  pickerCard: {
    margin: 16,
    marginBottom: 24,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  pickerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLLECTION.borderLight,
    gap: 2,
  },
  pickerPrice: { color: COLLECTION.green, fontSize: 12, fontWeight: "700" },
  reasonCard: {
    margin: 16,
    marginBottom: 24,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  reasonTitle: { fontSize: 17, fontWeight: "800", color: COLLECTION.text },
  reasonInput: {
    minHeight: 90,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 12,
    textAlignVertical: "top",
    color: COLLECTION.text,
  },
  reasonActions: { flexDirection: "row", gap: 8 },
  ghostBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  ghostText: { color: COLLECTION.greenDark, fontWeight: "800" },
  dangerBtn: {
    flex: 1.4,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.danger,
  },
});
