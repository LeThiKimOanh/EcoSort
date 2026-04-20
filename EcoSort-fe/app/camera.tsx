import React from "react";
import { View, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import CameraPermission from "../components/camera/CameraPermission";
import CameraHeader from "../components/camera/CameraHeader";
import ScannerFrame from "../components/camera/ScannerFrame";
import CameraActions from "../components/camera/CameraActions";
import { Stack } from "expo-router";

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return <CameraPermission onRequestPermission={requestPermission} />;
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <CameraView style={styles.camera} facing="back">
        <SafeAreaView style={styles.overlay}>
          <CameraHeader />
          <ScannerFrame />
          <CameraActions />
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
