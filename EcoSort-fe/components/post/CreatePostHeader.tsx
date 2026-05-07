import React from "react";

import { View, Text, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function CreatePostHeader() {
  return (
    <View style={styles.header}>
      <Text style={styles.step}>Bước 3/3</Text>

      <Text style={styles.title}>Chi tiết thu gom</Text>

      <Text style={styles.subtitle}>
        Hoàn tất thông tin để người thu gom có thể liên hệ với bạn
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 8,
  },

  step: {
    color: COLORS.primary,
    fontWeight: "700",
    marginBottom: 6,
  },

  title: {
    fontSize: 30,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 8,
  },

  subtitle: {
    color: COLORS.textMuted,
    lineHeight: 22,
    fontSize: 15,
  },
});
