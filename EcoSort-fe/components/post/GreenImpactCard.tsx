import React from "react";

import { View, Text, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function GreenImpactCard() {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>🌱 Góp phần xanh hơn</Text>

      <Text style={styles.description}>
        Việc tái chế giúp giảm lượng khí CO2, tiết kiệm tài nguyên và bảo vệ môi
        trường sống cho cộng đồng.
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>♻️</Text>

          <Text style={styles.statText}>Tái chế</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statValue}>🌍</Text>

          <Text style={styles.statText}>Giảm CO2</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statValue}>💧</Text>

          <Text style={styles.statText}>Tiết kiệm nước</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.primary,

    borderRadius: 24,

    padding: 22,
  },

  title: {
    color: "#FFF",

    fontSize: 20,

    fontWeight: "800",

    marginBottom: 12,
  },

  description: {
    color: "#E6F4EF",

    lineHeight: 24,

    fontSize: 15,

    marginBottom: 20,
  },

  statsRow: {
    flexDirection: "row",

    justifyContent: "space-between",
  },

  statBox: {
    flex: 1,

    alignItems: "center",
  },

  statValue: {
    fontSize: 28,

    marginBottom: 8,
  },

  statText: {
    color: "#E6F4EF",

    fontWeight: "600",

    fontSize: 12,
  },
});
