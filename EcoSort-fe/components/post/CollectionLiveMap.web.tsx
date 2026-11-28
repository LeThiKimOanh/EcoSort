import { StyleSheet, Text, View } from "react-native";

type Point = { latitude: number; longitude: number };

type CollectionLiveMapProps = {
  pickup: Point | null;
  collector: Point | null;
};

export default function CollectionLiveMap({ collector }: CollectionLiveMapProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>
        {collector
          ? "Vị trí người thu gom đã có. Mở trên điện thoại để xem bản đồ trực tiếp."
          : "Bản đồ trực tiếp chỉ hiện trên điện thoại."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 88,
    borderRadius: 16,
    backgroundColor: "#F3FBF6",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  text: { color: "#3F6B52", textAlign: "center", fontSize: 13, fontWeight: "600" },
});
