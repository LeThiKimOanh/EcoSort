import React from "react";

import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function CurrentLocationCard({ address, onRefresh }: any) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View>
          <Text style={styles.label}>📍 Vị trí hiện tại</Text>

          <Text style={styles.address}>{address || "Chưa có vị trí"}</Text>
        </View>

        <TouchableOpacity onPress={onRefresh}>
          <Text style={styles.refresh}>Làm mới</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 20,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  label: {
    color: COLORS.primary,
    fontWeight: "700",
    marginBottom: 6,
  },

  address: {
    color: COLORS.textDark,
    width: 240,
    lineHeight: 22,
  },

  refresh: {
    color: COLORS.primary,
    fontWeight: "700",
  },
});
