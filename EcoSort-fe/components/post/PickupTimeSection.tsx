import React from "react";

import { View, Text, TextInput, StyleSheet } from "react-native";

import COLORS from "../../constants/colors";

export default function PickupTimeSection({
  pickupDate,
  setPickupDate,
  pickupTimeFrom,
  setPickupTimeFrom,
  pickupTimeTo,
  setPickupTimeTo,
}: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Thời gian thu gom</Text>

      <TextInput
        value={pickupDate}
        onChangeText={setPickupDate}
        placeholder="YYYY-MM-DD"
        style={styles.input}
      />

      <View style={{ height: 12 }} />

      <View style={styles.row}>
        <TextInput
          value={pickupTimeFrom}
          onChangeText={setPickupTimeFrom}
          placeholder="08:00"
          style={styles.timeInput}
        />

        <TextInput
          value={pickupTimeTo}
          onChangeText={setPickupTimeTo}
          placeholder="10:00"
          style={styles.timeInput}
        />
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

  input: {
    backgroundColor: COLORS.background,

    borderRadius: 16,

    paddingHorizontal: 16,

    paddingVertical: 16,

    fontSize: 15,
  },

  row: {
    flexDirection: "row",

    gap: 12,
  },

  timeInput: {
    flex: 1,

    backgroundColor: COLORS.background,

    borderRadius: 16,

    paddingHorizontal: 16,

    paddingVertical: 16,
  },
});
