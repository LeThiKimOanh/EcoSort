import React from "react";

import { View, Text, Image, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function PostImageSection({ imageUri }: any) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Hình ảnh thực tế</Text>

        <Text style={styles.badge}>AI Scan</Text>
      </View>

      <Image source={{ uri: imageUri }} style={styles.image} />

      <Text style={styles.caption}>
        Ảnh được lấy từ kết quả quét rác gần nhất
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBg,

    borderRadius: 24,

    padding: 20,
  },

  header: {
    flexDirection: "row",

    justifyContent: "space-between",

    alignItems: "center",

    marginBottom: 16,
  },

  title: {
    fontSize: 18,

    fontWeight: "700",

    color: COLORS.textDark,
  },

  badge: {
    backgroundColor: COLORS.primaryLight,

    color: COLORS.primary,

    paddingHorizontal: 12,

    paddingVertical: 6,

    borderRadius: 12,

    fontWeight: "700",

    overflow: "hidden",
  },

  image: {
    width: "100%",

    height: 240,

    borderRadius: 20,

    marginBottom: 12,
  },

  caption: {
    color: COLORS.textMuted,

    lineHeight: 20,

    fontSize: 13,
  },
});
