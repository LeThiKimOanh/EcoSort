import React from "react";

import { View, Text, TextInput, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function CaptionSection({ caption, setCaption }: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Bạn đang nghĩ gì?</Text>

      <TextInput
        value={caption}
        onChangeText={setCaption}
        placeholder="Chia sẻ thêm về rác cần thu gom..."
        multiline
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 20,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },

  input: {
    minHeight: 120,
    backgroundColor: COLORS.background,
    borderRadius: 18,
    padding: 16,
    textAlignVertical: "top",
    lineHeight: 24,
  },
});
