import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
const GREEN = "#078653";
export default function CaptionSection({ caption, setCaption }: any) {
  return (
    <View style={s.card}>
      <View style={s.heading}>
        <MaterialCommunityIcons name="pencil-outline" size={23} color={GREEN} />
        <Text style={s.title}>Bạn đang nghĩ gì?</Text>
      </View>
      <TextInput
        value={caption}
        onChangeText={(v) => setCaption(v.slice(0, 500))}
        placeholder="Chia sẻ thêm về rác cần thu gom..."
        placeholderTextColor="#91A0B8"
        multiline
        maxLength={500}
        style={s.input}
      />
      <Text style={s.count}>{caption.length}/500</Text>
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
    minHeight: 92,
    backgroundColor: "#F4F7F7",
    borderRadius: 16,
    padding: 14,
    textAlignVertical: "top",
    fontSize: 14,
    lineHeight: 21,
    color: "#172D35",
  },
  count: {
    alignSelf: "flex-end",
    color: "#7B8B9D",
    fontSize: 11,
    marginTop: 5,
  },
});
