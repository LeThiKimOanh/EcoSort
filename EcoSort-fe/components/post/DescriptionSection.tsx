import React from "react";

import { View, Text, TextInput, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function DescriptionSection({
  description,
  setDescription,
}: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Ghi chú thêm</Text>

      <TextInput
        value={description}
        onChangeText={setDescription}
        placeholder="Mô tả tình trạng rác..."
        multiline
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBg,

    borderRadius: 24,

    padding: 20,
  },

  title: {
    fontSize: 18,

    fontWeight: "700",

    color: COLORS.textDark,

    marginBottom: 16,
  },

  input: {
    backgroundColor: COLORS.background,

    borderRadius: 18,

    padding: 16,

    minHeight: 120,

    textAlignVertical: "top",

    lineHeight: 22,
  },
});
