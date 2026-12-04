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
import { MaterialCommunityIcons } from "@expo/vector-icons";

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
      <Text style={styles.title}>
        Thời gian thu gom <Text style={styles.required}>(*)</Text>
      </Text>

      {/* START DATE */}
      <View style={styles.dateRow}>
        <View style={styles.dateColumn}>
          <Text style={styles.dateLabel}>Từ ngày</Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => openPicker("start")}
          >
            <MaterialCommunityIcons
              name="calendar-outline"
              size={18}
              color="#334155"
            />
            <Text style={styles.inputText}>
              {toDisplayDate(startDate) || "Chọn ngày bắt đầu"}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.dateColumn}>
          <Text style={styles.dateLabel}>Đến ngày</Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => openPicker("end")}
          >
            <MaterialCommunityIcons
              name="calendar-outline"
              size={18}
              color="#334155"
            />
            <Text style={styles.inputText}>
              {toDisplayDate(endDate) || "Chọn ngày kết thúc"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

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
                // iOS 14+ / Pro: spinner can render white-on-white inside Modal
                themeVariant="light"
                textColor="#0F172A"
                locale="vi-VN"
                style={styles.iosPicker}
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
    borderRadius: 23,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E8F4ED",
    shadowColor: "#14532D",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172D35",
    marginBottom: 14,
  },
  required: { color: "#D14343", fontSize: 12, fontWeight: "600" },

  dateRow: { flexDirection: "row", gap: 10 },
  dateColumn: { flex: 1, minWidth: 0, gap: 7 },
  dateLabel: { color: "#526477", fontSize: 12, fontWeight: "700" },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minHeight: 48,
  },
  inputText: { color: COLORS.textDark, fontSize: 11, flexShrink: 1 },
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
  iosPicker: {
    width: "100%",
    height: 216,
    alignSelf: "center",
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
