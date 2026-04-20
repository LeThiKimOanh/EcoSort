import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const HeroBanner = () => (
  <View style={styles.bannerContainer}>
    <Image
      source={{
        uri: "https://ktmt.vnmediacdn.com/stores/news_dataimages/nguyenthiluan/032020/17/14/in_article/0523_trong-rau-sach-tai-nha-bang-chai-nhua.png",
      }}
      style={styles.bannerImage}
    />

    <LinearGradient
      colors={["transparent", "rgba(46, 45, 45, 0.8)"]}
      style={styles.bannerOverlay}
    >
      <Text style={styles.bannerSubtitle}>CHÀO MỪNG ĐẾN VỚI GREENLIFE</Text>
      <Text style={styles.bannerTitle}>Cùng nhau kiến tạo tương lai xanh</Text>
    </LinearGradient>
  </View>
);

const styles = StyleSheet.create({
  bannerContainer: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 30,
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  bannerOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "55%",
    justifyContent: "flex-end",
    padding: 20,
  },
  bannerSubtitle: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  bannerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
    lineHeight: 24,
  },
});

export default HeroBanner;
