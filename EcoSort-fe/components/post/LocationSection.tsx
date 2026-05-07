import React from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import COLORS from "../../constants/colors";

export default function LocationSection({
  address,
  setAddress,
  onGetCurrentLocation,
}: any) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Địa điểm lấy hàng</Text>

        <TouchableOpacity onPress={onGetCurrentLocation}>
          <Text style={styles.action}>📍 Vị trí hiện tại</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        value={address}
        onChangeText={setAddress}
        placeholder="Nhập địa chỉ lấy hàng"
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

  action: {
    color: COLORS.primary,

    fontWeight: "700",
  },

  input: {
    backgroundColor: COLORS.background,

    borderRadius: 18,

    padding: 16,

    minHeight: 90,

    textAlignVertical: "top",

    lineHeight: 22,
  },
});
