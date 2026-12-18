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
  LayoutChangeEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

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

const CATEGORY_BOX_COLORS: Record<string, string> = {
  plastic: "#2563EB", // Xanh dương
  metal: "#D97706", // Vàng cam
  paper: "#059669", // Xanh lá
  cardboard: "#7C3AED", // Tím
  glass: "#0891B2", // Xanh ngọc
  other: "#DC2626", // Đỏ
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
  // 14 lớp model YOLO11 mới
  thung_carton: "Thùng carton",
  hop_bia_mong: "Hộp bìa mỏng",
  chai_thuy_tinh: "Chai thủy tinh",
  hu_ly_thuy_tinh: "Hũ / Ly thủy tinh",
  lon_nhom: "Lon nhôm",
  hop_thiec: "Hộp thiếc",
  kim_loai_khac: "Kim loại khác",
  giay_van_phong: "Giấy văn phòng",
  bao_tap_chi: "Báo / Tạp chí",
  ly_tui_giay: "Ly / Túi giấy",
  chai_nhua: "Chai nhựa",
  tui_nilon: "Túi nilon",
  hop_binh_nhua: "Hộp / Bình nhựa",
  rac_sinh_hoat: "Rác sinh hoạt",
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

type DetectionItem = {
  bbox: [number, number, number, number];
  prediction: string;
  category: string;
  item_name: string;
  item_name_en?: string;
  confidence: number;
};

type ImageSize = {
  width: number;
  height: number;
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
    try {
      return params.itemData ? JSON.parse(params.itemData as string) : null;
    } catch {
      return null;
    }
  }, [params.itemData]);

  // Danh sách toàn bộ vật thể từ YOLO11
  const detections: DetectionItem[] = useMemo(() => {
    try {
      const raw = paramString(params.detections);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [params.detections]);

  // Kích thước ảnh gốc để quy đổi tọa độ Bounding Box
  const imageSize: ImageSize | null = useMemo(() => {
    try {
      const raw = paramString(params.imageSize);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [params.imageSize]);

  const imageUri = paramString(params.imageUri) ?? "";

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [imageBoxLayout, setImageBoxLayout] = useState({ width: 0, height: 0 });
  const [showBoxes, setShowBoxes] = useState(true);

  const [status, setStatus] = useState<ActionState>(() =>
    resolveInitialStatus(priorActionType),
  );
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scrapCategoryStatus, setScrapCategoryStatus] =
    useState<ScrapCategoryStatus>("checking");

  // Vật thể đang được chọn để hiển thị chi tiết
  const activeDetection = detections[selectedIndex] || null;

  const displayData: ScanResult | null = useMemo(() => {
    if (!itemData) return null;
    if (!activeDetection || selectedIndex === 0) return itemData;

    return {
      ...itemData,
      name: activeDetection.item_name || activeDetection.prediction,
      category: activeDetection.category || itemData.category,
      categoryDisplayName: undefined,
      matchPercentage: Math.round((activeDetection.confidence || 0) * 100),
    };
  }, [itemData, activeDetection, selectedIndex]);

  useEffect(() => {
    if (!displayData) return;
    let active = true;
    getScrapMaterialPrices()
      .then((materials) => {
        if (!active) return;
        const categoryId = Number(displayData.categoryId);
        const scrapMaterialId = Number(displayData.scrapMaterialId);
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
  }, [displayData]);

  const isProcessed = status === "done" || status === "posted";

  if (!displayData) {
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

  const handleImageBoxLayout = (e: LayoutChangeEvent) => {
    const { width: boxW, height: boxH } = e.nativeEvent.layout;
    setImageBoxLayout({ width: boxW, height: boxH });
  };

  /**
   * Tính toán chính xác khung hình thực tế của ảnh khi dùng resizeMode="contain"
   * để vẽ Bounding Box khớp 100% lên từng vật thể trên ảnh
   */
  const renderBoundingBoxes = () => {
    if (
      !showBoxes ||
      detections.length === 0 ||
      !imageSize ||
      imageSize.width <= 0 ||
      imageSize.height <= 0 ||
      imageBoxLayout.width <= 0 ||
      imageBoxLayout.height <= 0
    ) {
      return null;
    }

    const containerW = imageBoxLayout.width;
    const containerH = imageBoxLayout.height;
    const imgRatio = imageSize.width / imageSize.height;
    const containerRatio = containerW / containerH;

    let renderedW = containerW;
    let renderedH = containerH;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > containerRatio) {
      renderedW = containerW;
      renderedH = containerW / imgRatio;
      offsetY = (containerH - renderedH) / 2;
    } else {
      renderedH = containerH;
      renderedW = containerH * imgRatio;
      offsetX = (containerW - renderedW) / 2;
    }

    const scaleX = renderedW / imageSize.width;
    const scaleY = renderedH / imageSize.height;

    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {detections.map((det, idx) => {
          const [x1, y1, x2, y2] = det.bbox || [0, 0, 0, 0];
          if (x2 <= x1 || y2 <= y1) return null;

          const left = offsetX + x1 * scaleX;
          const top = offsetY + y1 * scaleY;
          const boxW = (x2 - x1) * scaleX;
          const boxH = (y2 - y1) * scaleY;

          const isSelected = idx === selectedIndex;
          const color = CATEGORY_BOX_COLORS[det.category] || "#08A35B";
          const percent = Math.round((det.confidence || 0) * 100);

          return (
            <Pressable
              key={`${det.prediction}-${idx}`}
              onPress={() => setSelectedIndex(idx)}
              style={[
                styles.boundingBox,
                {
                  left,
                  top,
                  width: boxW,
                  height: boxH,
                  borderColor: color,
                  borderWidth: isSelected ? 3 : 1.8,
                  backgroundColor: isSelected
                    ? "rgba(255, 255, 255, 0.14)"
                    : "transparent",
                  zIndex: isSelected ? 10 : 5,
                },
              ]}
            >
              <View
                style={[
                  styles.boxLabelBadge,
                  {
                    backgroundColor: color,
                    top: top < 24 ? 2 : -22,
                  },
                ]}
              >
                <Text style={styles.boxLabelText} numberOfLines={1}>
                  #{idx + 1} {translateItem(det.item_name || det.prediction)}{" "}
                  {percent}%
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  };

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
        itemData: JSON.stringify(displayData),
        imageUri,
      },
    });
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
              {detections.length > 1
                ? `🌱 Phát hiện ${detections.length} vật thể trong ảnh`
                : "🌱 AI giúp bạn phân loại rác chính xác hơn"}
            </Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Khung hiển thị ảnh kèm Bounding Box */}
          <View style={styles.imageContainer}>
            <View
              style={styles.imageInnerWrapper}
              onLayout={handleImageBoxLayout}
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={styles.mainImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={[styles.mainImage, styles.imagePlaceholder]}>
                  <Ionicons name="image-outline" size={42} color="#8AA497" />
                  <Text style={styles.imagePlaceholderText}>
                    Không có ảnh minh họa
                  </Text>
                </View>
              )}

              {/* Vẽ khung Bounding Box lên trên ảnh */}
              {renderBoundingBoxes()}

              {/* Nút bật/tắt khung Bounding Box */}
              {detections.some(
                ({ bbox }) =>
                  Boolean(
                    bbox &&
                      bbox[2] > bbox[0] &&
                      bbox[3] > bbox[1],
                  ),
              ) && (
                <TouchableOpacity
                  style={styles.toggleBoxBtn}
                  onPress={() => setShowBoxes((prev) => !prev)}
                >
                  <Ionicons
                    name={showBoxes ? "eye" : "eye-off"}
                    size={15}
                    color="#FFFFFF"
                  />
                  <Text style={styles.imageOverlayText}>
                    {showBoxes
                      ? `Khung nhận diện (${detections.length})`
                      : "Hiện khung"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.contentWrapper}>
            {/* Thanh chọn nhanh khi phát hiện nhiều vật thể trong 1 ảnh */}
            {detections.length > 1 && (
              <View style={styles.multiObjectCard}>
                <View style={styles.multiObjectHeader}>
                  <Ionicons name="apps" size={18} color="#087A45" />
                  <Text style={styles.multiObjectTitle}>
                    Danh sách vật thể phát hiện ({detections.length} món)
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.multiObjectList}
                >
                  {detections.map((det, idx) => {
                    const isSelected = idx === selectedIndex;
                    const badgeColor =
                      CATEGORY_BOX_COLORS[det.category] || "#08A35B";
                    const pct = Math.round((det.confidence || 0) * 100);

                    return (
                      <TouchableOpacity
                        key={`${det.prediction}-chip-${idx}`}
                        onPress={() => setSelectedIndex(idx)}
                        style={[
                          styles.objectChip,
                          isSelected && {
                            backgroundColor: "#E7F6EE",
                            borderColor: badgeColor,
                            borderWidth: 2,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.chipDot,
                            { backgroundColor: badgeColor },
                          ]}
                        />
                        <Text
                          style={[
                            styles.objectChipText,
                            isSelected && styles.objectChipTextActive,
                          ]}
                        >
                          #{idx + 1}{" "}
                          {translateItem(det.item_name || det.prediction)} (
                          {pct}%)
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={[styles.section, styles.resultCard]}>
              <View style={styles.materialIconBox}>
                <Ionicons name="water-outline" size={54} color="#168BE1" />
              </View>
              <View style={styles.resultDetails}>
                <View style={styles.recyclableBadge}>
                  <Ionicons name="sync-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.recyclableText}>
                    {displayData.type?.toLowerCase() === "recyclable"
                      ? "Có thể tái chế"
                      : translateType(displayData.type) || "Đã nhận diện"}
                  </Text>
                </View>
                <Text style={styles.title} numberOfLines={2}>
                  {translateItem(displayData.name)}
                </Text>
                <Text style={styles.confidenceText}>
                  Độ tin cậy: {displayData.matchPercentage}%
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(0, Math.min(100, Number(displayData.matchPercentage) || 0))}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.classificationNote}>
                  Lưu ý: AI đang phân loại theo vật thể chính ở trung tâm. Nếu
                  ảnh có nhiều loại rác lẫn lộn, hãy bấm{" "}
                  <Text style={styles.classificationNoteEmphasis}>
                    Quét lại
                  </Text>{" "}
                  và chụp riêng từng món.
                </Text>
                <View style={styles.tagsContainer}>
                  <View style={[styles.tag, styles.tagCategory]}>
                    <Ionicons name="pricetag" size={14} color="#087A45" />
                    <Text style={styles.tagCategoryText}>
                      Danh mục:{" "}
                      {translateCategory(
                        displayData.categoryDisplayName || displayData.category,
                      ) || "—"}
                    </Text>
                  </View>
                  <View style={[styles.tag, styles.tagType]}>
                    <Ionicons name="layers" size={14} color="#087A45" />
                    <Text style={styles.tagTypeText}>
                      Loại vật liệu: {translateType(displayData.type) || "—"}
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
                      {displayData.co2Saved || "—"}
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
                      {displayData.waterSaved || "—"}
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
                      {displayData.decomposeTime || "—"}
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
                {displayData.action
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

            <WasteBinSuggestion category={displayData.category} />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <Text style={styles.actionReviewNote}>
            Kiểm tra lại phân loại vật liệu trước khi tạo bài đăng hoặc tích
            điểm.
          </Text>
          <View style={styles.actionsHeading}>
            <Ionicons name="flash" size={23} color="#0B8A50" />
            <Text style={styles.actionsTitle}>Hành động tiếp theo</Text>
          </View>
          {scrapCategoryStatus === "unavailable" ? (
            <View style={styles.unsupportedNotice}>
              <Ionicons name="information-circle" size={20} color="#B45309" />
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
    height: width * 0.62,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  imageInnerWrapper: {
    width: "100%",
    height: "100%",
    borderRadius: 24,
    backgroundColor: "#10231C",
    overflow: "hidden",
    position: "relative",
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
  },
  boundingBox: {
    position: "absolute",
    borderRadius: 6,
  },
  boxLabelBadge: {
    position: "absolute",
    left: -2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    maxWidth: 180,
  },
  boxLabelText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  toggleBoxBtn: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(20,38,33,0.72)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    zIndex: 20,
  },
  imageOverlayText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  multiObjectCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E7F1EA",
    elevation: 2,
    gap: 8,
  },
  multiObjectHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  multiObjectTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#14563B",
  },
  multiObjectList: {
    gap: 8,
    paddingRight: 8,
  },
  objectChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F4F8F6",
    borderWidth: 1,
    borderColor: "#DCE8E2",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  objectChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2C4A3E",
  },
  objectChipTextActive: {
    color: "#087A45",
    fontWeight: "800",
  },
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
  classificationNote: {
    color: "#74877E",
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  classificationNoteEmphasis: { fontWeight: "800" },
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
  actionReviewNote: {
    color: "#74877E",
    fontSize: 11,
    lineHeight: 15,
    paddingHorizontal: 3,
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
  disabledButton: { opacity: 0.6 },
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
});
