import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import WasteBinSuggestion from "../components/scan/WasteBinSuggestion";
import { binWaste } from "../services/waste_action.service";
import { getScrapMaterialPrices } from "../services/scrap_material.service";

const { width } = Dimensions.get("window");

const COLORS = {
  background: "#F4F7F6",
  primary: "#008a40",
  primaryLight: "#E6F4EF",
  textDark: "#1A2E35",
  textMuted: "#6B807A",
  cardBg: "#FFFFFF",
  border: "#E1E8E6",
};

const ITEM_NAME_VI: Record<string, string> = {
  "plastic bottle": "Chai nhựa",
  "drink can": "Lon nước ngọt",
  paper: "Giấy",
  cardboard: "Bìa carton",
  "glass bottle": "Chai thủy tinh",
  "mixed trash": "Rác hỗn hợp",
  plastic: "Nhựa",
  metal: "Đồ kim loại",
  glass: "Thủy tinh",
  battery: "Pin",
  "electronic waste": "Rác điện tử",
  clothes: "Quần áo cũ",
  cigarette: "Tàn thuốc",
  diaper: "Tã lót",
  "plastic bag": "Túi nhựa",
  "paper cup": "Cốc giấy",
  "plastic cup": "Cốc nhựa",
  straw: "Ống hút nhựa",
  styrofoam: "Hộp xốp",
  food: "Thức ăn thừa",
  "food waste": "Rác thực phẩm",
  can: "Lon kim loại",
};

const CATEGORY_NAME_VI: Record<string, string> = {
  plastic: "Nhựa",
  metal: "Kim loại",
  paper: "Giấy",
  glass: "Thủy tinh",
  cardboard: "Bìa carton",
  organic: "Rác hữu cơ",
  electronic: "Rác điện tử",
  hazardous: "Rác nguy hại",
  trash: "Rác thải",
  other: "Khác",
};

const TYPE_NAME_VI: Record<string, string> = {
  recyclable: "Có thể tái chế",
  organic: "Hữu cơ",
  hazardous: "Nguy hại",
  electronic: "Điện tử",
  mixed: "Hỗn hợp",
};

const translateItem = (value?: string) => {
  if (!value) return "";
  return ITEM_NAME_VI[value.toLowerCase()] || value;
};

const translateCategory = (value?: string) => {
  if (!value) return "";
  return CATEGORY_NAME_VI[value.toLowerCase()] || value;
};

const translateType = (value?: string) => {
  if (!value) return "";
  return TYPE_NAME_VI[value.toLowerCase()] || value;
};

type ScanResult = {
  name: string;
  category: string;
  categoryDisplayName?: string;
  categoryId?: number | null;
  scrapMaterialId?: number | null;
  wasteItemId?: number | null;
  type: string;
  action: string;
  matchPercentage: number;
  co2Saved?: string;
  waterSaved?: string;
  decomposeTime?: string;
};

type ActionState = "pending" | "done" | "posted";
type ScrapCategoryStatus = "checking" | "available" | "unavailable" | "error";

function paramFlag(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1" || raw === "true";
}

function paramString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolveInitialStatus(priorActionType?: string): ActionState {
  if (priorActionType === "BINNED") return "done";
  if (priorActionType === "POSTED") return "posted";
  return "pending";
}

export default function ScanResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const fromHistory = paramFlag(params.fromHistory);
  const priorActionType = paramString(params.priorActionType) ?? "";

  const scanId = Array.isArray(params.scanId)
    ? Number(params.scanId[0])
    : Number(params.scanId);

  const itemData: ScanResult | null = useMemo(() => {
    const raw = params.itemData;
    if (!raw) return null;
    if (typeof raw === "object" && !Array.isArray(raw)) return raw as ScanResult;
    try {
      return JSON.parse(String(raw));
    } catch {
      return null;
    }
  }, [params.itemData]);

  const imageUri = paramString(params.imageUri) ?? "";

  const [status, setStatus] = useState<ActionState>(() =>
    resolveInitialStatus(priorActionType),
  );
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scrapCategoryStatus, setScrapCategoryStatus] =
    useState<ScrapCategoryStatus>("checking");

  useEffect(() => {
    if (!itemData) return;
    let active = true;
    getScrapMaterialPrices()
      .then((materials) => {
        if (!active) return;
        const categoryId = Number(itemData.categoryId);
        const scrapMaterialId = Number(itemData.scrapMaterialId);
        const hasAvailableMaterial = materials.some(
          (material) =>
            (Number.isInteger(categoryId) &&
              categoryId > 0 &&
              Number(material.category_id) === categoryId) ||
            (Number.isInteger(scrapMaterialId) &&
              scrapMaterialId > 0 &&
              material.id === scrapMaterialId),
        );
        setScrapCategoryStatus(
          hasAvailableMaterial ? "available" : "unavailable",
        );
      })
      .catch((error) => {
        console.error("CHECK SCAN SCRAP CATEGORY ERROR:", error);
        if (active) setScrapCategoryStatus("error");
      });

    return () => {
      active = false;
    };
  }, [itemData]);

  const isProcessed = status === "done" || status === "posted";

  if (!itemData) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={[styles.container, styles.centerAll]}>
          <Text style={styles.loading}>
            Không đọc được kết quả quét. Hãy quét lại.
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{ marginTop: 16 }}
          >
            <Text style={{ color: COLORS.primary, fontWeight: "700" }}>
              Quay lại
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </>
    );
  }

  const handleBin = async () => {
    if (isProcessed || loading) return;

    try {
      setLoading(true);
      const result = await binWaste(scanId);
      setStatus("done");
      setPoints(result.points);
      Alert.alert("Thành công", `Bạn đã nhận ${result.points} điểm xanh 🌱`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không thể xử lý";
      Alert.alert("Lỗi", msg);
    } finally {
      setLoading(false);
    }
  };

  const goCreatePost = () => {
    router.push({
      pathname: "/create_post",
      params: {
        scanId: String(scanId),
        itemData: JSON.stringify(itemData),
        imageUri,
      },
    });
  };

  const renderPrimaryAction = () => {
    if (status === "done") {
      return (
        <View style={styles.processedBox}>
          <Ionicons name="checkmark-circle" size={22} color="#047857" />
          <Text style={styles.processedTitle}>Đã xử lý</Text>
          <Text style={styles.processedSub}>
            {fromHistory
              ? "Rác đã được bỏ vào thùng đúng cách"
              : points > 0
                ? `+${points} điểm xanh 🌱`
                : "Rác đã được bỏ vào thùng đúng cách"}
          </Text>
        </View>
      );
    }

    if (status === "posted") {
      return (
        <View style={[styles.processedBox, styles.processedBoxPosted]}>
          <Ionicons name="newspaper" size={22} color="#1D4ED8" />
          <Text style={[styles.processedTitle, styles.processedTitlePosted]}>
            Đã xử lý
          </Text>
          <Text style={styles.processedSub}>Đã tạo bài đăng thu gom</Text>
        </View>
      );
    }

    return (
      <TouchableOpacity
        style={[styles.primaryButton, loading && styles.disabledButton]}
        onPress={handleBin}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>
          {loading ? "Đang xử lý..." : "🗑️ Bỏ vào thùng"}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Pressable
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={10}
          >
            <Ionicons name="chevron-back" size={28} color="#087A45" />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {fromHistory ? "Chi tiết phân loại" : "Kết quả nhận diện"}
            </Text>
            <Text style={styles.headerSub}>
              🌱 AI giúp bạn phân loại rác chính xác hơn
            </Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.imageContainer}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.mainImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.mainImage, styles.imagePlaceholder]}>
                <Ionicons name="image-outline" size={42} color="#8AA497" />
                <Text style={styles.imagePlaceholderText}>
                  Không có ảnh minh họa
                </Text>
              </View>
            )}
            <View style={styles.imageOverlay}>
              <Ionicons name="search-outline" size={16} color="#FFFFFF" />
              <Text style={styles.imageOverlayText}>Ảnh vừa quét</Text>
            </View>
          </View>

          <View style={styles.contentWrapper}>
            <View style={[styles.section, styles.resultCard]}>
              <View style={styles.materialIconBox}>
                <Ionicons name="water-outline" size={54} color="#168BE1" />
              </View>
              <View style={styles.resultDetails}>
                <View style={styles.recyclableBadge}>
                  <Ionicons name="sync-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.recyclableText}>
                    {itemData.type?.toLowerCase() === "recyclable"
                      ? "Có thể tái chế"
                      : translateType(itemData.type) || "Đã nhận diện"}
                  </Text>
                </View>
                <Text style={styles.title} numberOfLines={2}>
                  {translateItem(itemData.name)}
                </Text>
                <Text style={styles.confidenceText}>
                  Độ tin cậy: {itemData.matchPercentage}%
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(0, Math.min(100, Number(itemData.matchPercentage) || 0))}%`,
                      },
                    ]}
                  />
                </View>
                <View style={styles.tagsContainer}>
                  <View style={[styles.tag, styles.tagCategory]}>
                    <Ionicons name="pricetag" size={14} color="#087A45" />
                    <Text style={styles.tagCategoryText}>
                      Danh mục:{" "}
                      {translateCategory(
                        itemData.categoryDisplayName || itemData.category,
                      ) || "—"}
                    </Text>
                  </View>
                  <View style={[styles.tag, styles.tagType]}>
                    <Ionicons name="layers" size={14} color="#087A45" />
                    <Text style={styles.tagTypeText}>
                      Loại vật liệu: {translateType(itemData.type) || "—"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.section, styles.impactCard]}>
              <View style={styles.impactHeader}>
                <View style={styles.headingRow}>
                  <Ionicons name="leaf" size={27} color="#0B8A50" />
                  <Text style={styles.sectionTitle}>
                    Giá trị xanh cho môi trường
                  </Text>
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color="#668A7A"
                  />
                </View>
              </View>

              <View style={styles.impactGrid}>
                <View style={styles.impactItem}>
                  <View style={[styles.impactIconCircle, styles.co2Circle]}>
                    <Ionicons name="cloud" size={25} color="#FFFFFF" />
                  </View>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Giảm CO₂</Text>
                    <Text style={styles.impactValue}>
                      {itemData.co2Saved || "—"}
                    </Text>
                  </View>
                </View>

                <View style={styles.impactItem}>
                  <View style={[styles.impactIconCircle, styles.waterCircle]}>
                    <Ionicons name="water" size={25} color="#FFFFFF" />
                  </View>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Tiết kiệm nước</Text>
                    <Text style={styles.impactValue}>
                      {itemData.waterSaved || "—"}
                    </Text>
                  </View>
                </View>

                <View style={styles.impactItem}>
                  <View style={[styles.impactIconCircle, styles.timeCircle]}>
                    <Ionicons name="leaf" size={25} color="#FFFFFF" />
                  </View>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Thời gian phân hủy</Text>
                    <Text style={styles.impactValue}>
                      {itemData.decomposeTime || "—"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.section, styles.instructionCard]}>
              <View style={styles.headingRow}>
                <Ionicons name="reader" size={26} color="#0B8A50" />
                <Text style={styles.sectionTitle}>Hướng dẫn xử lý</Text>
              </View>
              <View style={styles.instructionBody}>
                {itemData.action
                  ?.split(/\r?\n/)
                  .filter((line) => line.trim() !== "")
                  .map((line: string, i: number) => (
                    <View key={i} style={styles.bulletRow}>
                      <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{i + 1}</Text>
                      </View>
                      <Text style={styles.instructionText}>{line.trim()}</Text>
                    </View>
                  ))}
              </View>
            </View>

            <WasteBinSuggestion category={itemData.category} />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <View style={styles.actionsHeading}>
            <Ionicons name="flash" size={23} color="#0B8A50" />
            <Text style={styles.actionsTitle}>Hành động tiếp theo</Text>
          </View>
          {scrapCategoryStatus === "unavailable" ? (
            <View style={styles.unsupportedNotice}>
              <Ionicons
                name="information-circle"
                size={20}
                color="#B45309"
              />
              <Text style={styles.unsupportedText}>
                Vật liệu nhận diện được hiện chưa hỗ trợ đăng bán
              </Text>
            </View>
          ) : scrapCategoryStatus === "checking" ? (
            <Text style={styles.categoryCheckText}>
              Đang kiểm tra danh mục phế liệu...
            </Text>
          ) : scrapCategoryStatus === "error" ? (
            <Text style={styles.categoryCheckError}>
              Không thể kiểm tra danh mục phế liệu. Vui lòng thử lại sau.
            </Text>
          ) : null}
          {status === "done" ? (
            <View style={styles.processedBox}>
              <Ionicons name="checkmark-circle" size={20} color="#047857" />
              <Text style={styles.processedTitle}>
                Đã bỏ vào thùng thành công
              </Text>
              <Text style={styles.processedSub}>
                {fromHistory
                  ? "Lần quét này đã được xử lý"
                  : `+${points} điểm xanh 🌱`}
              </Text>
            </View>
          ) : status === "posted" ? (
            <View style={[styles.processedBox, styles.processedBoxPosted]}>
              <Ionicons name="checkmark-circle" size={20} color="#1D4ED8" />
              <Text
                style={[styles.processedTitle, styles.processedTitlePosted]}
              >
                Đã tạo bài đăng
              </Text>
            </View>
          ) : null}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.rescanButton]}
              onPress={() => router.replace("/camera")}
            >
              <Ionicons name="sync" size={23} color="#087A45" />
              <Text style={[styles.actionButtonText, styles.rescanText]}>
                Quét lại
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.postButton,
                (loading ||
                  status === "posted" ||
                  scrapCategoryStatus !== "available") &&
                  styles.disabledButton,
              ]}
              onPress={goCreatePost}
              disabled={
                loading ||
                status === "posted" ||
                scrapCategoryStatus !== "available"
              }
            >
              <Ionicons name="cart" size={24} color="#087A45" />
              <Text style={[styles.actionButtonText, styles.postText]}>
                Tạo bài đăng bán phế liệu
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.binButton,
                (loading || isProcessed) && styles.disabledButton,
              ]}
              onPress={handleBin}
              disabled={loading || isProcessed || fromHistory}
            >
              <Ionicons
                name={loading ? "hourglass" : "trash-bin"}
                size={23}
                color="#FFFFFF"
              />
              <Text style={[styles.actionButtonText, styles.binText]}>
                {loading ? "Đang xử lý..." : "Bỏ vào thùng tích điểm"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F8F5" },
  centerAll: { justifyContent: "center", alignItems: "center" },
  loading: { fontSize: 16, color: COLORS.textMuted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    gap: 10,
    backgroundColor: "#F0F8F5",
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#184B35",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { color: "#0C2833", fontSize: 22, fontWeight: "900" },
  headerSub: { color: "#58746E", fontSize: 12, marginTop: 4 },
  headerSpacer: { width: 48 },
  scrollContent: { paddingBottom: 230 },
  imageContainer: {
    width: "100%",
    height: width * 0.48,
    position: "relative",
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  imagePlaceholder: {
    backgroundColor: "#E8F0E8",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  imagePlaceholderText: { color: "#64786B", fontSize: 12 },
  mainImage: {
    width: "100%",
    height: "100%",
    borderRadius: 24,
    backgroundColor: "#E5F1EA",
  },
  imageOverlay: {
    position: "absolute",
    right: 26,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(20,38,33,0.58)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  imageOverlayText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  matchBadge: {
    position: "absolute",
    bottom: -12,
    right: 26,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    elevation: 4,
  },
  matchText: { fontSize: 12, color: COLORS.primary, fontWeight: "800" },
  contentWrapper: { paddingHorizontal: 14, paddingTop: 12, gap: 12 },
  section: { marginBottom: 0 },
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E7F1EA",
    elevation: 2,
  },
  materialIconBox: {
    width: 76,
    height: 92,
    borderRadius: 24,
    backgroundColor: "#E5F5F3",
    alignItems: "center",
    justifyContent: "center",
  },
  resultDetails: { flex: 1, minWidth: 0 },
  title: {
    fontSize: 23,
    fontWeight: "900",
    color: "#0C2833",
    marginBottom: 6,
    lineHeight: 29,
  },
  confidenceText: { fontSize: 14, color: "#183D35", marginBottom: 7 },
  progressTrack: {
    height: 8,
    borderRadius: 8,
    backgroundColor: "#E1E9E8",
    overflow: "hidden",
    marginBottom: 10,
  },
  progressFill: { height: "100%", borderRadius: 8, backgroundColor: "#08A35B" },
  recyclableBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 18,
    backgroundColor: "#24A943",
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginBottom: 6,
    maxWidth: "100%",
  },
  recyclableText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    flexShrink: 1,
  },
  tagsContainer: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    maxWidth: "100%",
  },
  tagCategory: { backgroundColor: "#E7F6EE", borderColor: "#E7F6EE" },
  tagCategoryText: {
    color: "#176B46",
    fontWeight: "700",
    fontSize: 10,
    flexShrink: 1,
  },
  tagType: { backgroundColor: "#EDF7F4", borderColor: "#E0E9E1" },
  tagTypeText: {
    color: "#345A4A",
    fontWeight: "700",
    fontSize: 10,
    flexShrink: 1,
  },
  impactCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E7F1EA",
    elevation: 2,
  },
  impactHeader: { marginBottom: 12 },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#14563B",
    flexShrink: 1,
  },
  impactSubtitle: { fontSize: 12, color: COLORS.primary, fontWeight: "500" },
  impactGrid: { flexDirection: "row", gap: 7 },
  impactItem: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    backgroundColor: "#EFF9F4",
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#ECFDF5",
  },
  impactIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  co2Circle: { backgroundColor: "#24A66A" },
  waterCircle: { backgroundColor: "#2498EC" },
  timeCircle: { backgroundColor: "#2FA66B" },
  impactIcon: { fontSize: 22, marginRight: 12 },
  impactTextWrap: { alignItems: "center", flex: 1, width: "100%" },
  impactLabel: {
    fontSize: 10,
    color: "#58746E",
    marginBottom: 3,
    textAlign: "center",
  },
  impactValue: {
    fontSize: 12,
    fontWeight: "900",
    color: "#0C2833",
    textAlign: "center",
  },
  instructionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E7F1EA",
    elevation: 2,
  },
  instructionBody: { marginTop: 10, gap: 9 },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#138C55",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 7,
    marginRight: 10,
  },
  instructionText: { flex: 1, fontSize: 13, lineHeight: 20, color: "#243D35" },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: "rgba(248,252,249,0.98)",
    borderTopWidth: 1,
    borderColor: "#E0ECE4",
    gap: 8,
  },
  actionsHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 3,
  },
  unsupportedNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
  },
  unsupportedText: {
    flex: 1,
    color: "#92400E",
    fontSize: 13,
    fontWeight: "700",
  },
  categoryCheckText: {
    color: "#64748B",
    fontSize: 12,
    textAlign: "center",
  },
  categoryCheckError: {
    color: "#B42318",
    fontSize: 12,
    textAlign: "center",
  },
  actionsTitle: { fontSize: 16, fontWeight: "900", color: "#14563B" },
  actionRow: { flexDirection: "row", gap: 7 },
  actionButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    paddingHorizontal: 5,
    paddingVertical: 8,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  rescanButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#15945B",
  },
  postButton: { backgroundColor: "#DDF4E7" },
  binButton: { backgroundColor: "#079653" },
  actionButtonText: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    fontWeight: "900",
  },
  rescanText: { color: "#087A45" },
  postText: { color: "#087A45" },
  binText: { color: "#FFFFFF" },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: "#FFF", fontSize: 15, fontWeight: "800" },
  processedBox: {
    backgroundColor: "#ECFDF5",
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    gap: 3,
  },
  processedBoxPosted: { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" },
  processedTitle: { color: "#047857", fontSize: 12, fontWeight: "800" },
  processedTitlePosted: { color: "#1D4ED8" },
  processedSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  secondaryRow: { flexDirection: "row", gap: 10 },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 15,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonFull: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 15,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: COLORS.textDark,
    fontSize: 13,
    fontWeight: "700",
  },
});
