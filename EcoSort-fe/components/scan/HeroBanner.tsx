import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

type Props = { onStartScan: () => void };

const HeroBanner = ({ onStartScan }: Props) => (
  <View style={styles.wrapper}>
    <View style={styles.bannerContainer}>
      <Image
        source={{
          uri: "https://ktmt.vnmediacdn.com/stores/news_dataimages/nguyenthiluan/032020/17/14/in_article/0523_trong-rau-sach-tai-nha-bang-chai-nhua.png",
        }}
        style={styles.bannerImage}
      />
      <LinearGradient
        colors={["rgba(13,57,39,0.04)", "rgba(13,57,39,0.84)"]}
        style={styles.bannerOverlay}
      >
        <Text style={styles.eyebrow}>ECOSORT · QUÉT RÁC THÔNG MINH</Text>
        <Text style={styles.bannerTitle}>Quét rác. Hiểu đúng. Sống xanh.</Text>
        <Text style={styles.bannerDescription}>
          Chỉ cần chụp ảnh, AI sẽ giúp bạn nhận diện và phân loại nhanh chóng.
        </Text>
      </LinearGradient>
    </View>
    <View style={styles.helperRow}>
      <Ionicons name="information-circle-outline" size={17} color="#58806A" />
      <Text style={styles.helperText}>
        Chụp rõ vật thể, đặt trên nền gọn và đủ sáng.
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrapper: { marginHorizontal: 16, marginTop: 8, marginBottom: 26 },
  bannerContainer: {
    height: 215,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#DCEBDD",
  },
  bannerImage: { width: "100%", height: "100%", resizeMode: "cover" },
  bannerOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "flex-end",
    padding: 18,
  },
  eyebrow: {
    color: "#E4F5E9",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 67,
  },
  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
    maxWidth: "95%",
  },
  bannerDescription: {
    color: "#F0F7F1",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    maxWidth: "95%",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 14,
    paddingVertical: 15,
    paddingHorizontal: 18,
    backgroundColor: "#087653",
    borderRadius: 18,
    shadowColor: "#075E43",
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
    elevation: 3,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    flex: 0,
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 11,
    paddingHorizontal: 3,
  },
  helperText: { flex: 1, color: "#5D7568", fontSize: 12, lineHeight: 17 },
});

export default HeroBanner;
