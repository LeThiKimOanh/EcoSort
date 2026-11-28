import { Alert, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { COLLECTION } from "@/styles/collection.theme";

type Props = {
  onPicked: (pick: {
    description: string;
    latitude: number;
    longitude: number;
    diameterKm: number;
  }) => void;
};

export default function ServiceAreaMapPicker(_props: Props) {
  return (
    <Pressable
      style={styles.openBtn}
      onPress={() =>
        Alert.alert(
          "Chọn trên điện thoại",
          "Bản đồ chọn khu vực thu gom dùng trên ứng dụng điện thoại.",
        )
      }
    >
      <Ionicons name="map" size={18} color="#fff" />
      <Text style={styles.openText}>Chọn khu vực trên bản đồ</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLLECTION.green,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  openText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
