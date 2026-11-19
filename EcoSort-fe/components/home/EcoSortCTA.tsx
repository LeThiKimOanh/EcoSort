import React from "react";
import {
  ImageBackground,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type EcoSortCTAProps = {
  /** Full banner background image created separately and saved in assets. */
  backgroundImage?: ImageSourcePropType;
  /** Connect this to an existing EcoSort screen/route when integrating. */
  onPress: () => void;
};

export default function EcoSortCTA({
  backgroundImage,
  onPress,
}: EcoSortCTAProps) {
  return (
    <ImageBackground
      source={backgroundImage}
      resizeMode="cover"
      style={styles.container}
      imageStyle={styles.backgroundImage}
    >
      <View style={styles.overlay}>
        <View style={styles.copyContainer}>
          <Text style={styles.eyebrow}>ECOSORT · SỐNG XANH MỖI NGÀY</Text>
          <Text style={styles.title}>Tái sinh nguồn năng lượng xanh</Text>
          <Text style={styles.description}>
            Kết nối nguồn phế liệu với người thu gom, để mỗi món đồ cũ có thêm
            một cơ hội được tái sinh.
          </Text>

          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            onPress={onPress}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Khám phá ngay</Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={17}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        {!backgroundImage && (
          <View pointerEvents="none" style={styles.placeholderDecoration}>
            <MaterialCommunityIcons name="recycle" size={76} color="#B7D3AA" />
            <MaterialCommunityIcons
              name="leaf"
              size={30}
              color="#7FA66F"
              style={styles.leafDecoration}
            />
          </View>
        )}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 240,
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 25,
    backgroundColor: "#E7F0DF",
    marginHorizontal: 10,
    marginVertical: 12,
  },
  backgroundImage: {
    borderRadius: 25,
  },
  overlay: {
    minHeight: 240,
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    paddingVertical: 20,
    paddingHorizontal: 27,
    backgroundColor: "rgba(231, 240, 223, 0.17)",
  },
  copyContainer: {
    width: "78%",
    zIndex: 1,
  },
  eyebrow: {
    color: "#0b3102",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  title: {
    color: "#60291b",
    fontSize: 22,
    lineHeight: 25,
    fontWeight: "800",
    marginBottom: 16,
  },
  description: {
    color: "#dbe1dd",
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 14,
  },
  button: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#28734B",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  placeholderDecoration: {
    position: "absolute",
    right: 12,
    top: 35,
    width: 100,
    height: 115,
    alignItems: "center",
    justifyContent: "center",
  },
  leafDecoration: {
    position: "absolute",
    right: 4,
    top: 3,
    transform: [{ rotate: "-25deg" }],
  },
});
