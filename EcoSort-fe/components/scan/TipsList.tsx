import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const TipsList = () => (
  <View style={styles.sectionContainer}>
    <View style={styles.sectionHeading}>
      <View>
        <Text style={styles.sectionEyebrow}>QUÉT CHÍNH XÁC HƠN</Text>
        <Text style={styles.sectionTitle}>Mẹo nhỏ</Text>
      </View>
      <Ionicons name="bulb-outline" size={23} color="#28734D" />
    </View>

    <View style={styles.tipCard}>
      <Ionicons
        name="water-outline"
        size={26}
        color="#0A704F"
        style={styles.tipIcon}
      />
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>Rửa sạch & Làm khô</Text>
        <Text style={styles.tipDesc}>
          Rửa sạch rác trước khi quét giúp hệ thống nhận diện chính xác hơn và
          bảo vệ môi trường.
        </Text>
      </View>
    </View>

    <View style={styles.tipCard}>
      <Ionicons
        name="sunny-outline"
        size={26}
        color="#0A704F"
        style={styles.tipIcon}
      />
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>Ánh sáng tự nhiên</Text>
        <Text style={styles.tipDesc}>
          Nên quét rác ở nơi có đủ ánh sáng để camera bắt được chi tiết vật
          liệu.
        </Text>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionEyebrow: {
    color: "#6B8A78",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 3,
  },
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#173C2D",
  },
  tipCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E7EFE8",
    padding: 15,
    marginBottom: 12,
  },
  tipIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  tipDesc: {
    fontSize: 12,
    color: "#607368",
    lineHeight: 20,
  },
});

export default TipsList;
