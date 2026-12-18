import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Platform,
  LayoutChangeEvent,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import CameraPermission from "../components/camera/CameraPermission";
import CameraHeader from "../components/camera/CameraHeader";
import ScannerFrame from "../components/camera/ScannerFrame";
import CameraActions from "../components/camera/CameraActions";
import axios, { isAxiosError } from "axios";
import Constants from "expo-constants";
import { getWasteCategoriesAPI } from "../services/waste.service";
import { uploadImage } from "../services/upload.service";
import api from "@/constants/api";
// Thêm dòng import này ở đầu file app/camera.tsx:
import * as ImageManipulator from "expo-image-manipulator";
// Ngưỡng tự tin tối ưu khớp với mô hình YOLO11n v3
const MIN_CONFIDENCE = 0.4;

// Bảng màu hiển thị khung Bounding Box theo từng nhóm rác
const CATEGORY_COLORS: Record<string, string> = {
  plastic: "#3B82F6", // Xanh dương
  metal: "#F59E0B", // Vàng cam
  paper: "#10B981", // Xanh lá
  cardboard: "#8B5CF6", // Tím
  glass: "#06B6D4", // Xanh ngọc
  other: "#EF4444", // Đỏ
};

export interface DetectionItem {
  bbox: [number, number, number, number]; // [x1, y1, x2, y2]
  prediction: string;
  category: string;
  item_name: string;
  item_name_en?: string;
  confidence: number;
}

function resolveMlBaseUrl(): string {
  const strip = (s: string) => s.trim().replace(/\/$/, "");
  const isEmulator = Constants.isDevice === false;

  if (Platform.OS === "android" && isEmulator) {
    return (
      strip(process.env.EXPO_PUBLIC_ML_API_URL_EMULATOR ?? "") ||
      "http://10.0.2.2:5000"
    );
  }
  if (Platform.OS === "ios" && isEmulator) {
    return (
      strip(process.env.EXPO_PUBLIC_ML_API_URL_IOS_SIM ?? "") ||
      "http://127.0.0.1:5000"
    );
  }

  const explicit = strip(process.env.EXPO_PUBLIC_ML_API_URL ?? "");
  if (explicit) return explicit;

  const apiUrl = strip(process.env.EXPO_PUBLIC_API_URL ?? "");
  if (apiUrl) {
    try {
      const u = new URL(apiUrl.replace(/\/$/, ""));
      return `${u.protocol}//${u.hostname}:5000`;
    } catch {}
  }

  return "http://192.168.1.116:5000";
}

const mlBaseUrl = resolveMlBaseUrl();
const mlTimeoutMs = Math.max(
  15000,
  Number(process.env.EXPO_PUBLIC_ML_TIMEOUT_MS) || 180000,
);

const mlHealthTimeoutMs = Math.min(
  20000,
  Number(process.env.EXPO_PUBLIC_ML_HEALTH_TIMEOUT_MS) || 12000,
);

async function ensureMlReachable(): Promise<void> {
  try {
    await axios.get(`${mlBaseUrl}/health`, {
      timeout: mlHealthTimeoutMs,
    });
  } catch (e: unknown) {
    if (isAxiosError(e)) {
      const timedOut = e.code === "ECONNABORTED" || /timeout/i.test(e.message);
      throw new Error(
        timedOut
          ? `Không thấy Flask (${mlBaseUrl}) sau ${mlHealthTimeoutMs / 1000}s.\n\n• Đã chạy: python app.py (Flask 0.0.0.0:5000)?\n• Điện thoại thật: EXPO_PUBLIC_ML_API_URL = http://<IPv4 từ ipconfig>:5000, cùng Wi‑Fi.\n• Android emulator: app dùng http://10.0.2.2:5000 (không dùng IP LAN).\n• Trên PC thử trình duyệt: http://127.0.0.1:5000/health`
          : `Không kết nối Flask (${mlBaseUrl}). ${e.message}`,
      );
    }
    throw e;
  }
}

async function postPredict(formData: FormData): Promise<any> {
  try {
    const res = await axios.post(`${mlBaseUrl}/predict`, formData, {
      timeout: mlTimeoutMs,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  } catch (e: unknown) {
    if (isAxiosError(e)) {
      const timedOut =
        e.code === "ECONNABORTED" ||
        /timeout/i.test(e.message) ||
        /timed out/i.test(String(e.cause ?? ""));
      if (timedOut) {
        throw new Error(
          `Hết thời gian chờ model (${mlTimeoutMs / 1000}s). Flask có chạy nhưng /predict không trả lời — xem terminal Flask có log lỗi hoặc ảnh quá lớn không.`,
        );
      }
      const status = e.response?.status;
      const body = e.response?.data;
      const detail =
        typeof body === "string"
          ? body.slice(0, 200)
          : JSON.stringify(body ?? "").slice(0, 200);
      throw new Error(
        status
          ? `AI lỗi HTTP ${status}: ${detail}`
          : `Không kết nối được Flask (${mlBaseUrl}). Bật app.py, cùng Wi‑Fi, đúng IP.`,
      );
    }
    throw e;
  }
}

function normalizeDetectionsFromAi(aiData: any): DetectionItem[] {
  if (!aiData || typeof aiData !== "object") {
    throw new Error("AI trả về dữ liệu không hợp lệ");
  }

  if (aiData.success === false) {
    throw new Error(aiData.error || "AI xử lý ảnh thất bại");
  }

  if (Array.isArray(aiData.detections) && aiData.detections.length > 0) {
    return aiData.detections.map((item: any) => ({
      bbox:
        Array.isArray(item.bbox) && item.bbox.length === 4
          ? item.bbox
          : [0, 0, 0, 0],
      prediction: item.prediction || "rac_sinh_hoat",
      category: item.category || "other",
      item_name: item.item_name || item.prediction || "Rác hỗn hợp",
      item_name_en: item.item_name_en || item.prediction || "Other",
      confidence: Number(item.confidence || 0),
    }));
  }

  if (aiData.prediction) {
    return [
      {
        bbox: [0, 0, 0, 0],
        prediction: aiData.prediction,
        category: aiData.category || "other",
        item_name: aiData.item_name || aiData.prediction,
        confidence: Number(aiData.confidence || 0),
      },
    ];
  }

  throw new Error(
    "AI không nhận diện được vật thể trong ảnh. Hãy chụp gần hơn hoặc chọn ảnh rõ nét hơn.",
  );
}

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [isFlashOn, setIsFlashOn] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedItem, setDetectedItem] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);

  // Kích thước khung hiển thị Camera trên màn hình để scale Bounding Box
  const [containerLayout, setContainerLayout] = useState({
    width: 0,
    height: 0,
  });

  const router = useRouter();

  const fetchCategories = useCallback(async () => {
    try {
      const res = await getWasteCategoriesAPI();
      setCategories(res.data?.data || []);
    } catch (error) {
      console.error("Fetch categories error:", error);
    }
  }, []);

  const requestCameraPermission = useCallback(async () => {
    const { status } = (await requestPermission?.()) || {
      status: "undetermined",
    };
    if (status !== "granted") {
      Alert.alert("Camera permission required", "Please allow camera access");
    }
  }, [requestPermission]);

  const requestMediaLibraryPermission = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Library permission required",
        "Please allow media library access",
      );
    }
  }, []);

  useEffect(() => {
    console.log("[camera] Flask ML URL:", mlBaseUrl);

    void (async () => {
      await requestCameraPermission();
      await requestMediaLibraryPermission();
      await fetchCategories();
    })();
  }, [
    requestPermission,
    requestCameraPermission,
    requestMediaLibraryPermission,
    fetchCategories,
  ]);

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerLayout({ width, height });
  };

  /**
   * Hàm xử lý chung kết quả từ AI cho cả chụp ảnh trực tiếp và chọn ảnh từ thư viện
   */
  const processAiResult = async (
    aiData: any,
    uploadedImageUrl: string,
    imageWidth: number,
    imageHeight: number,
  ) => {
    const detections = normalizeDetectionsFromAi(aiData);

    // Lọc các vật thể đạt ngưỡng tự tin và sắp xếp từ cao xuống thấp
    const validDetections = detections
      .filter((d) => d.confidence >= MIN_CONFIDENCE)
      .sort((a, b) => b.confidence - a.confidence);

    if (validDetections.length === 0) {
      Alert.alert(
        "Độ chính xác thấp",
        "Chưa nhận diện rõ vật thể. Vui lòng chụp gần hơn hoặc đảm bảo đủ ánh sáng.",
      );
      return;
    }

    const bestDetection = validDetections[0];

    // Cập nhật state để vẽ preview Bounding Box ngay trên màn hình Camera
    setDetectedItem({
      label: bestDetection.prediction,
      itemName: bestDetection.item_name,
      category: bestDetection.category,
      confidence: bestDetection.confidence,
      count: validDetections.length,
      detections: validDetections,
      imageSize: { width: imageWidth, height: imageHeight },
    });

    // Gửi vật thể chính (và danh sách detections) lên Backend lưu lịch sử quét
    const scanRes = await api.post("/scan", {
      imageUrl: uploadedImageUrl,
      label: bestDetection.prediction,
      itemName: bestDetection.item_name,
      category: bestDetection.category,
      confidence: bestDetection.confidence,
      detections: validDetections,
    });

    const scanData = scanRes.data.data;
    const scanId = scanRes.data.scanId;

    // Đợi 450ms để người dùng kịp nhìn thấy khung Bounding Box hiện lên trên vật thể trước khi chuyển trang
    await new Promise((resolve) => setTimeout(resolve, 450));

    router.push({
      pathname: "/scan_result",
      params: {
        scanId: String(scanId),
        itemData: JSON.stringify(scanData),
        imageUri: uploadedImageUrl,
        detections: JSON.stringify(validDetections),
        imageSize: JSON.stringify({ width: imageWidth, height: imageHeight }),
      },
    });
  };

  const takePicture = async () => {
    if (!cameraRef.current || isDetecting) return;

    try {
      setIsDetecting(true);
      setDetectedItem(null);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        exif: false,
      });

      if (!photo?.uri) {
        throw new Error("Không chụp được ảnh từ camera");
      }

      // Tính toán vùng cắt gọn khớp với khung quét trung tâm trên màn hình
      // Đồng thời chạy qua ImageManipulator để chuẩn hóa hướng xoay ảnh (hết lỗi lệch Bounding Box)
      const imgW = photo.width || 1080;
      const imgH = photo.height || 1920;

      const cropW = Math.round(imgW * 0.76);
      const cropH = Math.round(imgH * 0.62);
      const originX = Math.max(0, Math.round((imgW - cropW) / 2));
      const originY = Math.max(0, Math.round((imgH - cropH) / 2.2));

      const processedPhoto = await ImageManipulator.manipulateAsync(
        photo.uri,
        [
          {
            crop: {
              originX,
              originY,
              width: cropW,
              height: cropH,
            },
          },
        ],
        {
          compress: 0.85,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );

      // Dùng ảnh đã cắt gọn (processedPhoto) cho cả upload và AI predict để tọa độ bbox khớp 100%
      const uploadedImageUrl = await uploadImage(processedPhoto.uri);

      const formData = new FormData();
      formData.append("file", {
        uri: processedPhoto.uri,
        name: "image.jpg",
        type: "image/jpeg",
      } as any);

      await ensureMlReachable();
      const aiData = await postPredict(formData);

      await processAiResult(
        aiData,
        uploadedImageUrl,
        processedPhoto.width,
        processedPhoto.height,
      );
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Không gọi được server hoặc AI";
      console.error("SCAN ERROR:", error?.response?.data || error);
      Alert.alert("Lỗi quét", msg);
    } finally {
      setIsDetecting(false);
    }
  };

  const pickImage = async () => {
    if (isDetecting) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false, // Tắt cắt ảnh để giữ trọn khung hình khi chụp nhiều vật thể
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.[0]) return;

      setIsDetecting(true);
      setDetectedItem(null);

      const asset = result.assets[0];
      const uploadedImageUrl = await uploadImage(asset.uri);

      const formData = new FormData();
      formData.append("file", {
        uri: asset.uri,
        name: "gallery.jpg",
        type: "image/jpeg",
      } as any);

      await ensureMlReachable();
      const aiData = await postPredict(formData);

      await processAiResult(
        aiData,
        uploadedImageUrl,
        asset.width || 1080,
        asset.height || 1080,
      );
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Không thể nhận diện ảnh";
      console.error("PICK IMAGE ERROR:", error);
      Alert.alert("Lỗi", msg);
    } finally {
      setIsDetecting(false);
    }
  };

  const toggleFlash = () => {
    setIsFlashOn((prev) => !prev);
  };

  const handleClose = () => {
    router.back();
  };

  const handleInfoPress = () => {
    Alert.alert(
      "Hướng dẫn quét rác",
      "Đưa từng món rác vào giữa khung hình. Nếu chụp nhiều món cùng lúc, hãy xếp gọn các món cùng loại thay vì chụp một đống rác lớn chồng chất.",
    );
  };

  const handleActionButtonPress = (action: string) => {
    Alert.alert("Action", `You pressed ${action}`);
  };

  /**
   * Tính toán tọa độ vẽ Bounding Box tương ứng với kích thước màn hình điện thoại
   */
  const renderBoundingBoxes = () => {
    if (
      !detectedItem?.detections ||
      !detectedItem?.imageSize ||
      containerLayout.width === 0 ||
      containerLayout.height === 0
    ) {
      return null;
    }

    const { width: imgW, height: imgH } = detectedItem.imageSize;
    const scaleX = containerLayout.width / imgW;
    const scaleY = containerLayout.height / imgH;

    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {detectedItem.detections.map((det: DetectionItem, index: number) => {
          const [x1, y1, x2, y2] = det.bbox;
          if (x2 <= x1 || y2 <= y1) return null;

          const left = x1 * scaleX;
          const top = y1 * scaleY;
          const width = (x2 - x1) * scaleX;
          const height = (y2 - y1) * scaleY;
          const boxColor = CATEGORY_COLORS[det.category] || "#10B981";
          const percent = Math.round(det.confidence * 100);

          return (
            <View
              key={`${det.prediction}-${index}`}
              style={[
                styles.boundingBox,
                {
                  left,
                  top,
                  width,
                  height,
                  borderColor: boxColor,
                },
              ]}
            >
              <View style={[styles.labelBadge, { backgroundColor: boxColor }]}>
                <Text style={styles.labelText} numberOfLines={1}>
                  {det.item_name} ({percent}%)
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  if (!permission) return <View style={styles.container} />;
  if (!permission.granted)
    return <CameraPermission onRequestPermission={requestPermission} />;

  return (
    <View style={styles.container} onLayout={handleContainerLayout}>
      <Stack.Screen
        options={{
          headerShown: false,
          title: "Quét rác",
          headerTitle: "Quét rác",
        }}
      />
      <CameraView
        style={styles.camera}
        facing="back"
        ref={cameraRef}
        flash={isFlashOn ? "on" : "off"}
      />

      {/* Lớp vẽ Bounding Box cho tất cả các vật thể nhận diện được */}
      {renderBoundingBoxes()}

      <SafeAreaView style={styles.overlay}>
        <CameraHeader onClose={handleClose} onInfo={handleInfoPress} />
        <ScannerFrame
          isDetecting={isDetecting}
          detectedItem={detectedItem}
          categories={categories}
        />
        <CameraActions
          onTakePicture={takePicture}
          onPickImage={pickImage}
          onToggleFlash={toggleFlash}
          isFlashOn={isFlashOn}
          isDetecting={isDetecting}
          detectedItem={detectedItem}
          onActionButtonPress={handleActionButtonPress}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.25)",
    zIndex: 2,
  },
  boundingBox: {
    position: "absolute",
    borderWidth: 2.5,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    zIndex: 1,
  },
  labelBadge: {
    position: "absolute",
    top: -24,
    left: -2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    maxWidth: 220,
  },
  labelText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
