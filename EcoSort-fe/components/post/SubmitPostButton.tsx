import React from "react";

import { TouchableOpacity, Text, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function SubmitPostButton({ loading, onSubmit }: any) {
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onSubmit}
      disabled={loading}
    >
      <Text style={styles.text}>
        {loading ? "Đang đăng..." : "Đăng bài thu gom"}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: COLORS.primary,

    paddingVertical: 18,

    borderRadius: 18,

    alignItems: "center",
  },

  text: {
    color: "#FFF",

    fontSize: 16,

    fontWeight: "800",
  },
});
