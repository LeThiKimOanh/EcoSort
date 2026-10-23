import { StyleSheet, Text, View } from "react-native";

import type { PointsMapViewProps } from "./points-map.types";

/** react-native-maps không hỗ trợ web; hiển thị thông báo thay thế. */
export default function PointsMapView(_props: PointsMapViewProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>
        Bản đồ chỉ khả dụng trên ứng dụng Android/iOS.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ECFDF5",
  },
  text: { color: "#475569", fontSize: 14 },
});
