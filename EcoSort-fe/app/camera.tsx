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

import { getWasteCategoriesAPI } from "../services/waste.service";
import { uploadImage } from "../services/upload.service";
import api from "@/constants/api";

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [isFlashOn, setIsFlashOn] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedItem, setDetectedItem] = useState<any>(null);

  const [categories, setCategories] = useState<any[]>([]);

  const router = useRouter();

  useEffect(() => {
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

      const aiRes = await fetch("http://192.168.1.9:5000/predict", {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const aiData = await aiRes.json();
      console.log("AI result:", aiData);

      if (!aiData?.prediction) {
        throw new Error("AI không trả về kết quả");
      }

      const scanRes = await api.post("/scan", {
        imageUrl: uploadedImageUrl,
        label: aiData.prediction,
        confidence: aiData.confidence,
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
      console.error("SCAN ERROR:", error?.response?.data || error.message);
      Alert.alert("Lỗi", "Không gọi được server hoặc AI");
    } finally {
      setIsDetecting(false);
    }
  };
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (result.canceled) return;

      setIsDetecting(true);
      console.log("Picked:", result.assets[0].uri);
    } catch {
      Alert.alert("Error", "Failed to pick image");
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
