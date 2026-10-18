import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
export default function DescriptionSection({
  description,
  setDescription,
}: any) {
  return (
    <View style={s.card}>
      <View style={s.heading}>
        <MaterialCommunityIcons
          name="text-box-outline"
          size={23}
          color="#078653"
        />
        <Text style={s.title}>Ghi chú thêm</Text>
      </View>
      <TextInput
        value={description}
        onChangeText={(v) => setDescription(v.slice(0, 300))}
        placeholder="Ví dụ: Giữ giấy khô, sạch trước khi bỏ\nGấp gọn hoặc buộc lại\nPhân loại vào rác tái chế..."
        placeholderTextColor="#91A0B8"
        multiline
        maxLength={300}
        style={s.input}
      />
      <Text style={s.count}>{description.length}/300</Text>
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
    gap: 10,
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "800", color: "#172D35" },
  input: {
    backgroundColor: "#F4F7F7",
    borderRadius: 16,
    padding: 14,
    minHeight: 105,
    textAlignVertical: "top",
    lineHeight: 21,
    fontSize: 13,
    color: "#172D35",
  },
  count: {
    alignSelf: "flex-end",
    color: "#7B8B9D",
    fontSize: 11,
    marginTop: 5,
  },
});
