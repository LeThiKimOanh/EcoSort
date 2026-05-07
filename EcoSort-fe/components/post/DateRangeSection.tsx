import React, { useState } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  StyleSheet,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import COLORS from "../../constants/colors";

export default function DateRangeSection({
  startDate,
  setStartDate,
  endDate,
  setEndDate,
}: any) {
  const [showStartPicker, setShowStartPicker] = useState(false);

  const [showEndPicker, setShowEndPicker] = useState(false);

  const formatDate = (date: Date) => {
    return date.toISOString().split("T")[0];
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Khoảng thời gian thu gom</Text>

      {/* START DATE */}
      <TouchableOpacity
        style={styles.input}
        onPress={() => setShowStartPicker(true)}
      >
        <Text style={styles.inputText}>{startDate || "📅 Từ ngày"}</Text>
      </TouchableOpacity>

      {/* END DATE */}
      <TouchableOpacity
        style={[
          styles.input,
          {
            marginTop: 12,
          },
        ]}
        onPress={() => setShowEndPicker(true)}
      >
        <Text style={styles.inputText}>{endDate || "📅 Đến ngày"}</Text>
      </TouchableOpacity>

      {/* START PICKER */}
      {showStartPicker && (
        <DateTimePicker
          value={startDate ? new Date(startDate) : new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(event, selectedDate) => {
            setShowStartPicker(false);

            if (selectedDate) {
              setStartDate(formatDate(selectedDate));
            }
          }}
        />
      )}

      {/* END PICKER */}
      {showEndPicker && (
        <DateTimePicker
          value={endDate ? new Date(endDate) : new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(event, selectedDate) => {
            setShowEndPicker(false);

            if (selectedDate) {
              setEndDate(formatDate(selectedDate));
            }
          }}
        />
      )}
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
    backgroundColor: COLORS.background,

    borderRadius: 16,

    paddingHorizontal: 16,

    paddingVertical: 18,
  },

  inputText: {
    color: COLORS.textDark,

    fontSize: 15,
  },
});
