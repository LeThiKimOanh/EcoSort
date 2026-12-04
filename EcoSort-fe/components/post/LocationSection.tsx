import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
export default function LocationSection({
  address,
  setAddress,
  onGetCurrentLocation,
}: any) {
  return (
    <View style={s.card}>
      <View style={s.header}>
        <View style={s.heading}>
          <MaterialCommunityIcons
            name="truck-fast-outline"
            size={23}
            color="#078653"
          />
          <Text style={s.title}>
            Địa điểm lấy hàng <Text style={s.required}>(*)</Text>
          </Text>
        </View>
        <TouchableOpacity style={s.action} onPress={onGetCurrentLocation}>
          <MaterialCommunityIcons name="map-marker" size={16} color="#078653" />
          <Text style={s.actionText}>Dùng vị trí hiện tại</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        value={address}
        onChangeText={setAddress}
        placeholder="Nhập địa chỉ lấy hàng"
        placeholderTextColor="#91A0B8"
        multiline
        style={s.input}
      />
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
    gap: 8,
  },
  heading: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  title: { fontSize: 16, fontWeight: "800", color: "#172D35", flexShrink: 1 },
  required: { color: "#D14343", fontSize: 11, fontWeight: "600" },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E5F6EF",
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  actionText: { color: "#078653", fontWeight: "800", fontSize: 10 },
  input: {
    backgroundColor: "#F4F7F7",
    borderRadius: 14,
    padding: 13,
    minHeight: 52,
    textAlignVertical: "center",
    fontSize: 13,
    lineHeight: 19,
    color: "#172D35",
  },
});
