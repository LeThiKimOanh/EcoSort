import React, { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";

import CameraPermission from "../components/camera/CameraPermission";
import CameraHeader from "../components/camera/CameraHeader";
import ScannerFrame from "../components/camera/ScannerFrame";
import CameraActions from "../components/camera/CameraActions";

import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { getWasteCategoriesAPI } from "../services/waste.service";
import { uploadImage } from "../services/upload.service";
import api from "@/constants/api";

/** Flask ML: emulator/simulator dùng IP đặc biệt; máy thật dùng LAN trong .env */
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
    } catch {
      /* ignore */
    }
  }
  return "http://192.168.1.168:5000";
}

const mlBaseUrl = resolveMlBaseUrl();

/** RN fetch (whatwg-fetch) có timeout cứng ~60s; axios cho phép chờ model lâu hơn. */
const mlTimeoutMs = Math.max(
  15000,
  Number(process.env.EXPO_PUBLIC_ML_TIMEOUT_MS) || 180000,
);

const mlHealthTimeoutMs = Math.min(
  20000,
  Number(process.env.EXPO_PUBLIC_ML_HEALTH_TIMEOUT_MS) || 12000,
);

/** Fail nhanh nếu không có Flask / sai IP / firewall (không chờ 180s). */
async function ensureMlReachable(): Promise<void> {
  try {
    await axios.get(`${mlBaseUrl}/health`, {
      timeout: mlHealthTimeoutMs,
    });
  } catch (e: unknown) {
    if (axios.isAxiosError(e)) {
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
    const res = await axios.post<{ prediction?: string; confidence?: number }>(
      `${mlBaseUrl}/predict`,
      formData,
      {
        timeout: mlTimeoutMs,
      },
    );
    return res.data;
  } catch (e: unknown) {
    if (axios.isAxiosError(e)) {
      const timedOut =
        e.code === "ECONNABORTED" ||
        /timeout/i.test(e.message) ||
        /timed out/i.test(String(e.cause ?? ""));
      if (timedOut) {
        throw new Error(
          `Hết thời gian chờ model (${mlTimeoutMs / 1000}s). Flask có chạy nhưng /predict không trả lời — xem terminal Flask có log "invoke xong" không; model có thể treo hoặc ảnh quá lớn.`,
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

function normalizeDetectionsFromAi(aiData: any) {
  if (!aiData || typeof aiData !== "object") {
    throw new Error("AI trả về dữ liệu không hợp lệ");
  }

  if (aiData.success === false) {
    throw new Error(aiData.error || "AI xử lý ảnh thất bại");
  }

  if (Array.isArray(aiData.detections) && aiData.detections.length > 0) {
    return aiData.detections;
  }

  // Backward-compatible format: { prediction, confidence }
  if (aiData.prediction) {
    return [
      {
        prediction: aiData.prediction,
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

  const router = useRouter();

  useEffect(() => {
    console.log("[camera] Flask ML URL:", mlBaseUrl);
    requestCameraPermission();
    requestMediaLibraryPermission();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await getWasteCategoriesAPI();

      setCategories(res.data?.data || []);
    } catch (error) {
      console.error("Fetch categories error:", error);
    }
  };

  const requestCameraPermission = async () => {
    const { status } = (await requestPermission?.()) || {
      status: "undetermined",
    };
    if (status !== "granted") {
      Alert.alert("Camera permission required", "Please allow camera access");
    }
  };

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Library permission required",
        "Please allow media library access",
      );
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      setIsDetecting(true);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      console.log("Captured:", photo.uri);
      console.log("Uploading image...");

      const uploadedImageUrl = await uploadImage(photo.uri);

      console.log("Uploaded URL:", uploadedImageUrl);

      const formData = new FormData();

      formData.append("file", {
        uri: photo.uri,
        name: "image.jpg",
        type: "image/jpeg",
      } as any);

      await ensureMlReachable();

      const aiData = await postPredict(formData);

      console.log("AI result:", aiData);

      /* DETECTIONS */
      const detections = normalizeDetectionsFromAi(aiData);

      /* BEST CONFIDENCE */
      const bestDetection = detections.reduce(
        (best: any, current: any) =>
          current.confidence > best.confidence ? current : best,
        detections[0],
      );

      const prediction = bestDetection.prediction;

      const confidence = bestDetection.confidence;

      console.log("BEST DETECTION:", bestDetection);
      setDetectedItem({
        label: prediction,

        confidence: confidence,

        detections,
      });

      const scanRes = await api.post("/scan", {
        imageUrl: uploadedImageUrl,

        label: prediction,

        confidence: confidence,
      });
      const { scanId, data } = scanRes.data;
      console.log("SCAN RAW:", scanRes.data);

      const scanData = scanRes.data.data;

      router.push({
        pathname: "/scan_result",
        params: {
          scanId: String(scanId),
          itemData: JSON.stringify(scanData),
          imageUri: uploadedImageUrl,
        },
      });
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
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],

        allowsEditing: true,

        aspect: [4, 3],

        quality: 1,
      });

      if (result.canceled) return;

      setIsDetecting(true);

      const imageUri = result.assets[0].uri;

      console.log("Picked:", imageUri);

      /* =========================
       UPLOAD IMAGE
    ========================= */
      const uploadedImageUrl = await uploadImage(imageUri);

      console.log("Uploaded URL:", uploadedImageUrl);

      /* =========================
       FORM DATA
    ========================= */
      const formData = new FormData();

      formData.append("file", {
        uri: imageUri,
        name: "gallery.jpg",
        type: "image/jpeg",
      } as any);

      /* =========================
       CHECK AI SERVER
    ========================= */
      await ensureMlReachable();

      /* =========================
       AI PREDICT
    ========================= */
      const aiData = await postPredict(formData);

      console.log("AI result:", aiData);

      const detections = normalizeDetectionsFromAi(aiData);

      /* =========================
       BEST DETECTION
    ========================= */
      const bestDetection = detections.reduce(
        (best: any, current: any) =>
          current.confidence > best.confidence ? current : best,
        detections[0],
      );

      /* =========================
       CONFIDENCE CHECK
    ========================= */
      if (bestDetection.confidence < 0.6) {
        Alert.alert(
          "Độ chính xác thấp",
          "Ảnh chưa rõ. Vui lòng chọn ảnh khác hoặc chụp gần vật thể hơn.",
        );

        return;
      }

      const prediction = bestDetection.prediction;

      const confidence = bestDetection.confidence;

      console.log("BEST DETECTION:", bestDetection);

      setDetectedItem({
        label: prediction,

        confidence,

        detections,
      });

      /* =========================
       SAVE SCAN
    ========================= */
      const scanRes = await api.post("/scan", {
        imageUrl: uploadedImageUrl,

        label: prediction,

        confidence,
      });

      const scanData = scanRes.data.data;

      const scanId = scanRes.data.scanId;

      /* =========================
       NAVIGATE RESULT
    ========================= */
      router.push({
        pathname: "/scan_result",

        params: {
          scanId: String(scanId),

          itemData: JSON.stringify(scanData),

          imageUri: uploadedImageUrl,
        },
      });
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
    setIsFlashOn(!isFlashOn);
  };

  const handleClose = () => {
    router.back();
  };

  const handleInfoPress = () => {};

  const handleActionButtonPress = (action: string) => {
    Alert.alert("Action", `You pressed ${action}`);
  };

  if (!permission) return <View style={styles.container} />;
  if (!permission.granted)
    return <CameraPermission onRequestPermission={requestPermission} />;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <CameraView
        style={styles.camera}
        facing="back"
        ref={cameraRef}
        flash={isFlashOn ? "on" : "off"}
      >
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
      </CameraView>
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
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
});
