import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type EcoSortCTAProps = {
  onPress: () => void;
};

export default function EcoSortCTA({ onPress }: EcoSortCTAProps) {
  return (
    <View style={styles.card}>
      <Image
        source={require("@/assets/images/ecosort-collector-banner.jpg")}
        style={styles.photo}
        resizeMode="cover"
      />
      <View style={styles.footer}>
        <View style={styles.copy}>
          <Text style={styles.title}>Đăng ký làm người thu gom</Text>
          <Text style={styles.description}>
            Nhận đơn phế liệu gần nhà, đi thu gom và nhận tiền sau mỗi giao dịch.
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.85}
          onPress={onPress}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Đăng ký ngay</Text>
          <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3F0E7",
  },
  photo: {
    width: "100%",
    height: 168,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#F4FBF6",
  },
  copy: {
    flex: 1,
  },
  title: {
    color: "#145C38",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800",
  },
  description: {
    color: "#3E6652",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#16845B",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});
