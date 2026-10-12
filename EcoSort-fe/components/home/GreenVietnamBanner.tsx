import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import styles from "@/styles/home.styles";

/** Khung banner không đặt background image; có thể thêm ảnh tre/phong cảnh sau. */
export default function GreenVietnamBanner() {
  const router = useRouter();
  return (
    <View style={styles.greenBannerWrap}>
      <View style={styles.greenBannerDecorTop}><Ionicons name="leaf" size={30} color="#9CB58B" /><Ionicons name="leaf" size={20} color="#6F9567" /></View>
      <View style={styles.greenBannerContent}>
        <Text style={styles.greenBannerTitle}>Vì một Việt Nam xanh hơn</Text>
        <Text style={styles.greenBannerDescription}>Mỗi hành động nhỏ{`\n`}đều tạo nên thay đổi lớn.</Text>
        <TouchableOpacity style={styles.greenBannerButton} activeOpacity={0.85} onPress={() => router.push("/(tabs)/collection_post")}>
          <Text style={styles.greenBannerButtonText}>Tìm hiểu thêm</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <View style={styles.greenBannerIllustration}><Ionicons name="earth-outline" size={78} color="#6FAD88" /><Ionicons name="leaf" size={24} color="#4D8C5A" /></View>
    </View>
  );
}
