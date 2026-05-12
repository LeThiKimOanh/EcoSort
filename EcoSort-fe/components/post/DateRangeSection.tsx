import React, { useState } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  StyleSheet,
  Modal,
  Pressable,
} from "react-native";

import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";

import COLORS from "../../constants/colors";

export default function DateRangeSection({
  startDate,
  setStartDate,
  endDate,
  setEndDate,
}: any) {
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const [iosPickerTarget, setIosPickerTarget] = useState<
    "start" | "end" | null
  >(null);
  const [iosTempDate, setIosTempDate] = useState(new Date());

  const toApiDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const toDisplayDate = (apiDate?: string) => {
    if (!apiDate) return "";
    const [y, m, d] = String(apiDate).split("-");
    if (!y || !m || !d) return apiDate;
    return `${d}/${m}/${y}`;
  };

  const parseApiDate = (apiDate?: string) => {
    if (!apiDate) return new Date();
    const [y, m, d] = String(apiDate).split("-").map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  };

  const openAndroidPicker = (type: "start" | "end") => {
    const currentValue =
      type === "start" ? parseApiDate(startDate) : parseApiDate(endDate);

    DateTimePickerAndroid.open({
      value: currentValue,
      mode: "date",
      is24Hour: true,
      onChange: (event, selectedDate) => {
        if (event.type !== "set" || !selectedDate) return;
        if (type === "start") {
          setStartDate(toApiDate(selectedDate));
        } else {
          setEndDate(toApiDate(selectedDate));
        }
      },
    });
  };

  const openPicker = (type: "start" | "end") => {
    if (Platform.OS === "android") {
      openAndroidPicker(type);
      return;
    }
    const currentValue =
      type === "start" ? parseApiDate(startDate) : parseApiDate(endDate);
    setIosPickerTarget(type);
    setIosTempDate(currentValue);
    setIosPickerVisible(true);
  };

  const closeIosPicker = () => {
    setIosPickerVisible(false);
    setIosPickerTarget(null);
  };

  const confirmIosPicker = () => {
    if (!iosPickerTarget) return closeIosPicker();
    if (iosPickerTarget === "start") {
      setStartDate(toApiDate(iosTempDate));
    } else {
      setEndDate(toApiDate(iosTempDate));
    }
    closeIosPicker();
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Khoảng thời gian thu gom</Text>

      {/* START DATE */}
      <TouchableOpacity
        style={styles.input}
        onPress={() => openPicker("start")}
      >
        <Text style={styles.inputText}>
          {toDisplayDate(startDate) || "📅 Từ ngày"}
        </Text>
      </TouchableOpacity>

      {/* END DATE */}
      <TouchableOpacity
        style={[
          styles.input,
          {
            marginTop: 12,
          },
        ]}
        onPress={() => openPicker("end")}
      >
        <Text style={styles.inputText}>
          {toDisplayDate(endDate) || "📅 Đến ngày"}
        </Text>
      </TouchableOpacity>

      {/* START PICKER */}
      {Platform.OS === "ios" ? (
        <Modal
          transparent
          animationType="fade"
          visible={iosPickerVisible}
          onRequestClose={closeIosPicker}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {iosPickerTarget === "start" ? "Chọn từ ngày" : "Chọn đến ngày"}
              </Text>

              <DateTimePicker
                value={iosTempDate}
                mode="date"
                display="spinner"
                onChange={(_event, selectedDate) => {
                  if (selectedDate) {
                    setIosTempDate(selectedDate);
                  }
                }}
              />

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnGhost]}
                  onPress={closeIosPicker}
                >
                  <Text style={styles.modalBtnGhostText}>Hủy</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnPrimary]}
                  onPress={confirmIosPicker}
                >
                  <Text style={styles.modalBtnPrimaryText}>Chọn</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 8,
    textAlign: "center",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  modalBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnGhost: {
    backgroundColor: "#EEF2F7",
  },
  modalBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  modalBtnGhostText: {
    color: "#475569",
    fontWeight: "700",
  },
  modalBtnPrimaryText: {
    color: "#FFF",
    fontWeight: "700",
  },
});
