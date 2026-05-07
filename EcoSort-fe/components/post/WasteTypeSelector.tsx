import React from "react";

import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

const WASTE_TYPES = [
  {
    key: "plastic",
    label: "Nhựa",
    icon: "🧴",
  },

  {
    key: "paper",
    label: "Giấy",
    icon: "📄",
  },

  {
    key: "metal",
    label: "Kim loại",
    icon: "🥫",
  },

  {
    key: "glass",
    label: "Thủy tinh",
    icon: "🍾",
  },

  {
    key: "organic",
    label: "Hữu cơ",
    icon: "🍃",
  },

  {
    key: "electronic",
    label: "Điện tử",
    icon: "🔌",
  },
];

export default function WasteTypeSelector({ value, onChange }: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Loại rác thải</Text>

      <View style={styles.grid}>
        {WASTE_TYPES.map((item) => {
          const active = value === item.key;

          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.item, active && styles.activeItem]}
              onPress={() => onChange(item.key)}
            >
              <Text style={styles.icon}>{item.icon}</Text>

              <Text style={[styles.label, active && styles.activeLabel]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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

  grid: {
    flexDirection: "row",

    flexWrap: "wrap",

    gap: 12,
  },

  item: {
    width: "30%",

    backgroundColor: COLORS.background,

    borderRadius: 18,

    paddingVertical: 18,

    alignItems: "center",
  },

  activeItem: {
    backgroundColor: COLORS.primary,
  },

  icon: {
    fontSize: 24,

    marginBottom: 8,
  },

  label: {
    color: COLORS.textDark,

    fontWeight: "600",

    fontSize: 13,
  },

  activeLabel: {
    color: "#FFF",
  },
});
