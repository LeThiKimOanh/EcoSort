import React, { useMemo, useState } from "react";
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
  type: string;
  action: string;
  matchPercentage: number;
  co2Saved?: string;
  waterSaved?: string;
  decomposeTime?: string;
};

type ActionState = "pending" | "done" | "posted";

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
    try {
      return params.itemData ? JSON.parse(params.itemData as string) : null;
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

  const isProcessed = status === "done" || status === "posted";

  if (!itemData) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={[styles.container, styles.centerAll]}>
          <Text style={styles.loading}>
            Đang phân tích dữ liệu môi trường...
          </Text>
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
        <LinearGradient colors={["#059669", "#10B981"]} style={styles.header}>
          <Pressable
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={10}
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {fromHistory ? "Chi tiết phân loại" : "Kết quả quét"}
            </Text>
            <Text style={styles.headerSub}>
              {itemData.matchPercentage}% chính xác
            </Text>
          </View>

          <View style={styles.headerSpacer} />
        </LinearGradient>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri: imageUri || "https://via.placeholder.com/400",
              }}
              style={styles.mainImage}
              resizeMode="cover"
            />
            <View style={styles.matchBadge}>
              <Text style={styles.matchText}>
                ✨ {itemData.matchPercentage}% Chính xác
              </Text>
            </View>
          </View>

          <View style={styles.contentWrapper}>
            <View style={styles.section}>
              <Text style={styles.title}>{translateItem(itemData.name)}</Text>

              <View style={styles.tagsContainer}>
                <View style={[styles.tag, styles.tagCategory]}>
                  <Text style={styles.tagCategoryText}>
                    {translateCategory(itemData.category)}
                  </Text>
                </View>
                <View style={[styles.tag, styles.tagType]}>
                  <Text style={styles.tagTypeText}>
                    {translateType(itemData.type)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.section, styles.impactCard]}>
              <View style={styles.impactHeader}>
                <Text style={styles.sectionTitle}>
                  🌍 Giá trị xanh cho môi trường
                </Text>
                <Text style={styles.impactSubtitle}>
                  Tại sao bạn nên phân loại đúng cách?
                </Text>
              </View>

              <View style={styles.impactGrid}>
                <View style={styles.impactItem}>
                  <Text style={styles.impactIcon}>🌱</Text>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Giảm CO2</Text>
                    <Text style={styles.impactValue}>
                      {itemData.co2Saved || "Không có dữ liệu"}
                    </Text>
                  </View>
                </View>

                <View style={styles.impactItem}>
                  <Text style={styles.impactIcon}>💧</Text>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Tiết kiệm nước</Text>
                    <Text style={styles.impactValue}>
                      {itemData.waterSaved || "Không có dữ liệu"}
                    </Text>
                  </View>
                </View>

                <View style={styles.impactItem}>
                  <Text style={styles.impactIcon}>⏳</Text>
                  <View style={styles.impactTextWrap}>
                    <Text style={styles.impactLabel}>Thời gian phân hủy</Text>
                    <Text style={styles.impactValue}>
                      {itemData.decomposeTime || "Không có dữ liệu"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.section, styles.instructionCard]}>
              <Text style={styles.sectionTitle}>♻️ Hướng dẫn xử lý</Text>
              <View style={styles.instructionBody}>
                {itemData.action
                  ?.split(/\r?\n/)
                  .filter((line) => line.trim() !== "")
                  .map((line: string, i: number) => (
                    <View key={i} style={styles.bulletRow}>
                      <View style={styles.bulletPoint} />
                      <Text style={styles.instructionText}>{line.trim()}</Text>
                    </View>
                  ))}
              </View>
            </View>

            <WasteBinSuggestion category={itemData.category} />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          {renderPrimaryAction()}

          {!fromHistory && status === "pending" && (
            <View style={styles.secondaryRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={goCreatePost}
                disabled={loading}
              >
                <Text style={styles.secondaryButtonText}>📢 Tạo bài đăng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => router.replace("/camera")}
              >
                <Text style={styles.secondaryButtonText}>🔄 Quét lại</Text>
              </TouchableOpacity>
            </View>
          )}

          {fromHistory && status === "pending" && (
            <TouchableOpacity
              style={styles.secondaryButtonFull}
              onPress={goCreatePost}
              disabled={loading}
            >
              <Text style={styles.secondaryButtonText}>
                📢 Tạo bài đăng thu gom
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerAll: {
    justifyContent: "center",
    alignItems: "center",
  },
  loading: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  headerSub: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 11,
    marginTop: 1,
  },
  headerSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingBottom: 220,
  },
  imageContainer: {
    width: "100%",
    height: width * 0.72,
    position: "relative",
  },
  mainImage: {
    width: "100%",
    height: "100%",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  matchBadge: {
    position: "absolute",
    bottom: -12,
    right: 20,
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  matchText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "800",
  },
  contentWrapper: {
    paddingHorizontal: 16,
    paddingTop: 24,
    gap: 20,
  },
  section: {
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 14,
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagCategory: {
    backgroundColor: COLORS.primaryLight,
    borderColor: "transparent",
  },
  tagCategoryText: {
    color: "#15803D",
    fontWeight: "700",
    fontSize: 12,
  },
  tagType: {
    backgroundColor: "#DBEAFE",
    borderColor: COLORS.border,
  },
  tagTypeText: {
    color: COLORS.textMuted,
    fontWeight: "600",
    fontSize: 12,
  },
  impactCard: {
    backgroundColor: "#e6fbec",
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  impactHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  impactSubtitle: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "500",
  },
  impactGrid: {
    gap: 10,
  },
  impactItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#ECFDF5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  impactIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  impactTextWrap: {
    flex: 1,
  },
  impactLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  impactValue: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  instructionCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    padding: 18,
  },
  instructionBody: {
    marginTop: 12,
    gap: 10,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 7,
    marginRight: 10,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.textDark,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    gap: 10,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "800",
  },
  processedBox: {
    backgroundColor: "#ECFDF5",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    gap: 4,
  },
  processedBoxPosted: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  processedTitle: {
    color: "#047857",
    fontSize: 15,
    fontWeight: "800",
  },
  processedTitlePosted: {
    color: "#1D4ED8",
  },
  processedSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  secondaryRow: {
    flexDirection: "row",
    gap: 10,
  },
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
