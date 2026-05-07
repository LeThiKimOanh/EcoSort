import React from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import COLORS from "../../constants/colors";

export default function QuantitySection({ quantity, setQuantity, unit }: any) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Khối lượng ước tính</Text>

      <View style={styles.row}>
        <TextInput
          value={quantity}
          onChangeText={setQuantity}
          placeholder="0.0"
          keyboardType="numeric"
          style={styles.input}
        />

        <TouchableOpacity style={styles.unitButton}>
          <Text style={styles.unitText}>{unit}</Text>
        </TouchableOpacity>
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

  row: {
    flexDirection: "row",

    gap: 12,
  },

  input: {
    flex: 1,

    backgroundColor: COLORS.background,

    borderRadius: 16,

    paddingHorizontal: 16,

    paddingVertical: 16,

    fontSize: 16,
  },

  unitButton: {
    backgroundColor: COLORS.primaryLight,

    borderRadius: 16,

    paddingHorizontal: 22,

    justifyContent: "center",
  },

  unitText: {
    color: COLORS.primary,

    fontWeight: "700",
  },
});
