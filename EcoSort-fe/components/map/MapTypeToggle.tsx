import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export type MapKind = "standard" | "hybrid";

type Props = {
  value: MapKind;
  onChange: (next: MapKind) => void;
  /** Khoảng cách từ đáy màn hình (để tránh các thành phần khác). */
  bottom?: number;
};

/** Nút nổi góc phải dưới: đổi giữa bản đồ thường và bản đồ vệ tinh. */
export default function MapTypeToggle({ value, onChange, bottom = 16 }: Props) {
  const satellite = value === "hybrid";
  return (
    <Pressable
      style={({ pressed }) => [
        styles.btn,
        { bottom },
        satellite && styles.btnActive,
        pressed && styles.pressed,
      ]}
      onPress={() => onChange(satellite ? "standard" : "hybrid")}
      accessibilityLabel={
        satellite ? "Chuyển sang bản đồ thường" : "Chuyển sang bản đồ vệ tinh"
      }
    >
      <Ionicons
        name={satellite ? "map-outline" : "earth"}
        size={18}
        color={satellite ? "#fff" : "#059669"}
      />
      <Text style={[styles.text, satellite && styles.textActive]}>
        {satellite ? "Bản đồ 2D" : "Vệ tinh"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    position: "absolute",
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  btnActive: { backgroundColor: "#059669", borderColor: "#059669" },
  pressed: { opacity: 0.85 },
  text: { fontSize: 12, fontWeight: "700", color: "#065F46" },
  textActive: { color: "#fff" },
});
