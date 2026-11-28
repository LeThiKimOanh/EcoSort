import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
export default function SubmitPostButton({ loading, onSubmit, label }: any) {
  return (
    <TouchableOpacity
      style={[s.button, loading && s.disabled]}
      onPress={onSubmit}
      disabled={loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color="#FFF" />
      ) : (
        <View style={s.row}>
          <MaterialCommunityIcons name="send" size={19} color="#FFF" />
          <Text style={s.text}>{label || "Đăng bài thu gom"}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
const s = StyleSheet.create({
  button: {
    backgroundColor: "#078653",
    paddingVertical: 17,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#078653",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  text: { color: "#FFF", fontSize: 16, fontWeight: "900" },
  disabled: { opacity: 0.7 },
});
