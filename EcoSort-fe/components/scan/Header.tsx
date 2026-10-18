import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const Header = () => (
  <View style={styles.headerContainer}>
    <View style={styles.brandMark}>
      <Ionicons name="leaf" size={19} color="#FFFFFF" />
    </View>
    <View style={styles.titleWrap}>
      <Text style={styles.brandName}>EcoSort</Text>
      <Text style={styles.headerTitle}>Quét rác · Phân loại thông minh</Text>
    </View>
    <View style={styles.headerAccent}>
      <Ionicons name="scan-outline" size={21} color="#28734D" />
    </View>
  </View>
);

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 25,
    paddingBottom: 12,
    gap: 10,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#087653",
    alignItems: "center",
    justifyContent: "center",
  },
  titleWrap: { flex: 1 },
  brandName: {
    color: "#28734D",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#173C2D" },
  headerAccent: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#E4F2E8",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default Header;
