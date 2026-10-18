import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
export default function QuantitySection({ quantity, setQuantity, unit }: any) {
  return (
    <View style={s.card}>
      <View style={s.heading}>
        <MaterialCommunityIcons
          name="scale-bathroom"
          size={23}
          color="#078653"
        />
        <Text style={s.title}>Khối lượng ước tính</Text>
      </View>
      <View style={s.row}>
        <TextInput
          value={quantity}
          onChangeText={(v) =>
            setQuantity(v.replace(/[^0-9.,]/g, "").replace(",", "."))
          }
          placeholder="0.0"
          placeholderTextColor="#91A0B8"
          keyboardType="decimal-pad"
          style={s.input}
        />
        <View style={s.unit}>
          <Text style={s.unitText}>{unit}</Text>
        </View>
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
    gap: 10,
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "800", color: "#172D35" },
  row: { flexDirection: "row", gap: 10 },
  input: {
    flex: 1,
    backgroundColor: "#F4F7F7",
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: "#172D35",
  },
  unit: {
    minWidth: 72,
    backgroundColor: "#E1F5ED",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  unitText: { color: "#078653", fontWeight: "800", fontSize: 15 },
});
