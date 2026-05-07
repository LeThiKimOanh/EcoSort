import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import WasteBinSuggestion from "../components/scan/WasteBinSuggestion";
import { binWaste, postWaste } from "../services/waste_action.service";

const { width } = Dimensions.get("window");

// Bảng màu Eco Brand Identity
const COLORS = {
  background: "#F4F7F6", // Trắng xám nhạt, tự nhiên
  primary: "#008A5E", // Xanh môi trường chủ đạo
  primaryLight: "#E6F4EF", // Xanh nhạt để highlight
  textDark: "#1A2E35", // Đen đá (không dùng đen tuyệt đối)
  textMuted: "#6B807A", // Xám xanh cho phụ đề
  cardBg: "#FFFFFF",
  border: "#E1E8E6",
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

export default function ScanResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const scanId = Array.isArray(params.scanId)
    ? Number(params.scanId[0])
    : Number(params.scanId);

  let itemData: ScanResult | null = null;

  try {
    itemData = params.itemData ? JSON.parse(params.itemData as string) : null;
  } catch (e) {
    console.log("Parse error:", e);
  }

  const imageUri = params.imageUri as string;
  const [status, setStatus] = useState<"pending" | "done" | "posted">(
    "pending",
  );
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(false);

  if (!itemData) {
    return (
      <SafeAreaView style={[styles.container, styles.centerAll]}>
        <Text style={styles.loading}>Đang phân tích dữ liệu môi trường...</Text>
      </SafeAreaView>
    );
  }
  const handleBin = async () => {
    try {
      setLoading(true);

      console.log("CLICK BIN");
      console.log("scanId:", scanId);

      const result = await binWaste(scanId);

      console.log("BIN RESULT:", result);

      setStatus("done");
      setPoints(result.points);

      Alert.alert("Thành công", `Bạn đã nhận ${result.points} điểm xanh 🌱`);
    } catch (err: any) {
      console.log("BIN ERROR:", err?.response?.data || err.message);

      Alert.alert("Lỗi", "Không thể xử lý");
    } finally {
      setLoading(false);
    }
  };
  const handlePost = async () => {
    try {
      setLoading(true);

      const result = await postWaste(scanId);

      setStatus("posted");
      setPoints(result.points);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };
  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HÌNH ẢNH HERO */}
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
          {/* HEADER: TITLE & CATEGORY */}
          <View style={styles.section}>
            <Text style={styles.title}>{itemData.name?.toUpperCase()}</Text>

            <View style={styles.tagsContainer}>
              <View style={[styles.tag, styles.tagCategory]}>
                <Text style={styles.tagCategoryText}>
                  {itemData.category?.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.tag, styles.tagType]}>
                <Text style={styles.tagTypeText}>
                  {itemData.type?.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* IMPACT HIGHLIGHT (Tại sao phải tái chế) */}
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

          {/* INSTRUCTION (Hướng dẫn xử lý) */}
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
      {/* FLOATING ACTION AREA */}
      <View style={styles.bottomBar}>
        {/* ACTION CHÍNH */}
        {status === "done" ? (
          <View style={styles.successBox}>
            <Text style={styles.successTitle}>
              ✅ Đã bỏ vào thùng đúng cách
            </Text>

            <Text style={styles.successPoints}>+{points} điểm xanh 🌱</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleBin}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? "Đang xử lý..." : "🗑️ Bỏ vào thùng"}
            </Text>
          </TouchableOpacity>
        )}

        {/* ACTION PHỤ */}
        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() =>
              router.push({
                pathname: "/create_post",
                params: {
                  scanId: String(scanId),
                  itemData: JSON.stringify(itemData),
                  imageUri,
                },
              })
            }
          >
            <Text style={styles.secondaryButtonText}>📢 Tạo bài đăng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.back()}
          >
            <Text style={styles.secondaryButtonText}>🔄 Quét lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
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
    fontFamily: "System",
  },
  scrollContent: {
    paddingBottom: 220,
  },

  /* IMAGE AREA */
  imageContainer: {
    width: "100%",
    height: width * 0.8,
    position: "relative",
  },
  mainImage: {
    width: "100%",
    height: "100%",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  matchBadge: {
    position: "absolute",
    bottom: -15,
    right: 24,
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  matchText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: "800",
  },

  /* MAIN CONTENT AREA */
  contentWrapper: {
    paddingHorizontal: 20,
    paddingTop: 30,
    gap: 24,
  },
  section: {
    marginBottom: 8,
  },

  /* TITLE & TAGS */
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 12,
    lineHeight: 34,
  },

  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagCategory: {
    backgroundColor: COLORS.primaryLight,
    borderColor: "transparent",
  },
  tagCategoryText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  tagType: {
    backgroundColor: "transparent",
    borderColor: COLORS.border,
  },
  tagTypeText: {
    color: COLORS.textMuted,
    fontWeight: "600",
    fontSize: 13,
  },

  /* IMPACT CARD (HIGHLIGHT) */
  impactCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 24,
    padding: 24,
  },
  impactHeader: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  impactSubtitle: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: "500",
  },
  impactGrid: {
    gap: 16,
  },
  impactItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.cardBg,
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  impactIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  impactTextWrap: {
    flex: 1,
  },
  impactLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  impactValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textDark,
  },

  /* INSTRUCTION CARD */
  instructionCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 15,
    elevation: 2,
  },
  instructionBody: {
    marginTop: 16,
    gap: 14,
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
    marginTop: 8,
    marginRight: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.textDark,
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 42,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    gap: 14,
  },

  /* PRIMARY ACTION */
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },

  primaryButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  /* SECONDARY ROW */
  secondaryRow: {
    flexDirection: "row",
    gap: 12,
  },

  secondaryButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryButtonText: {
    color: COLORS.textDark,
    fontSize: 14,
    fontWeight: "700",
  },

  /* SUCCESS STATE */
  successBox: {
    backgroundColor: "#E6F4EF",
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#008A5E",
  },

  successTitle: {
    color: "#008A5E",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 6,
    textAlign: "center",
  },

  successPoints: {
    color: COLORS.textDark,
    fontSize: 14,
    fontWeight: "700",
  },
});
