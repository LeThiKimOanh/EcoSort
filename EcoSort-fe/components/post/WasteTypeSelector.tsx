import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
const GREEN = "#078653";
const TYPES = [
  { key: "plastic", label: "Nhựa", icon: "bottle-soda-outline" },
  { key: "paper", label: "Giấy", icon: "file-document-outline" },
  { key: "metal", label: "Kim loại", icon: "can-outline" },
  { key: "glass", label: "Thủy tinh", icon: "bottle-wine-outline" },
  { key: "organic", label: "Hữu cơ", icon: "leaf" },
  { key: "electronic", label: "Điện tử", icon: "power-plug-outline" },
  { key: "general", label: "Khác", icon: "trash-can-outline" },
] as const;
export default function WasteTypeSelector({
  value,
  onChange,
  detectedCategory,
}: any) {
  return (
    <View style={s.card}>
      <View style={s.heading}>
        <MaterialCommunityIcons name="recycle" size={23} color={GREEN} />
        <Text style={s.title}>
          Chọn loại vật liệu <Text style={s.required}>(*)</Text>
        </Text>
        {detectedCategory ? (
          <View style={s.detected}>
            <Text style={s.detectedText}>Đã nhận diện: {detectedCategory}</Text>
            <MaterialCommunityIcons
              name="check-circle"
              size={16}
              color="#15803D"
            />
          </View>
        ) : null}
      </View>
      <View style={s.grid}>
        {TYPES.map((item) => {
          const active = value === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.8}
              style={[s.item, active && s.active]}
              onPress={() => onChange(item.key)}
            >
              <MaterialCommunityIcons
                name={item.icon as any}
                size={27}
                color={active ? "#1674D1" : "#3F6470"}
              />
              <Text style={[s.label, active && s.activeLabel]}>
                {item.label}
              </Text>
              {active ? (
                <View style={s.check}>
                  <MaterialCommunityIcons name="check" size={13} color="#FFF" />
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 23,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E8F4ED",
    shadowColor: "#14532D",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 14,
    flexWrap: "wrap",
  },
  title: { fontSize: 18, fontWeight: "800", color: "#172D35", flex: 1 },
  required: { color: "#D14343", fontSize: 12, fontWeight: "600" },
  detected: { flexDirection: "row", alignItems: "center", gap: 4 },
  detectedText: { color: GREEN, fontWeight: "700", fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  item: {
    width: "31.5%",
    minHeight: 86,
    borderRadius: 16,
    backgroundColor: "#F3F6F6",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: "transparent",
    position: "relative",
    paddingVertical: 10,
  },
  active: { backgroundColor: "#E7F7EF", borderColor: GREEN },
  label: { fontSize: 12, fontWeight: "700", color: "#243A42" },
  activeLabel: { color: "#075E3D" },
  check: {
    position: "absolute",
    right: 5,
    top: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#15803D",
    alignItems: "center",
    justifyContent: "center",
  },
});
