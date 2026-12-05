import React from "react";

import { View, Text, TextInput, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function ContactSection({ contactPhone, setContactPhone }: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        Thông tin liên hệ <Text style={styles.required}>(*)</Text>
      </Text>

      <TextInput
        value={contactPhone}
        onChangeText={setContactPhone}
        placeholder="Nhập số điện thoại"
        keyboardType="phone-pad"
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

  required: {
    color: "#D14343",
    fontSize: 13,
    fontWeight: "600",
  },

  input: {
    backgroundColor: COLORS.background,

    borderRadius: 16,

    paddingHorizontal: 16,

    paddingVertical: 16,

    fontSize: 15,

    color: COLORS.textDark,
  },
});
