import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
export default function CurrentLocationCard({ address, onRefresh }: any) {
  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={s.labelRow}>
          <MaterialCommunityIcons name="map-marker" size={22} color="#078653" />
          <Text style={s.label}>Vị trí hiện tại</Text>
        </View>
        <TouchableOpacity style={s.refresh} onPress={onRefresh}>
          <MaterialCommunityIcons
            name="crosshairs-gps"
            size={16}
            color="#078653"
          />
          <Text style={s.refreshText}>Làm mới</Text>
        </TouchableOpacity>
      </View>
      <Text style={s.address}>
        {address || "Chưa xác định vị trí hiện tại"}
      </Text>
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
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  label: { fontSize: 17, fontWeight: "800", color: "#172D35" },
  refresh: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#E5F6EF",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  refreshText: { color: "#078653", fontWeight: "800", fontSize: 12 },
  address: {
    backgroundColor: "#F4F7F7",
    borderRadius: 14,
    padding: 13,
    color: "#53677D",
    fontSize: 13,
    lineHeight: 19,
  },
});
