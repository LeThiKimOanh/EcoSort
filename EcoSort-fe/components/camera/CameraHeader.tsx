import React from "react";
import { View, TouchableOpacity, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface CameraHeaderProps {
  onClose?: () => void;
  onInfo?: () => void;
}

const CameraHeader = ({ onClose, onInfo }: CameraHeaderProps) => (
  <View style={styles.topControls}>
    <TouchableOpacity style={styles.iconButton} onPress={onClose}>
      <Ionicons name="close" size={24} color="#fff" />
    </TouchableOpacity>

    <View style={styles.titleContainer}>
      <Text style={styles.appTitle}>GreenLife</Text>
      <View style={styles.statusBadge}>
        <View style={styles.statusDot} />
        <Text style={styles.statusText}>AI SCANNER ACTIVE</Text>
      </View>
    </View>

    <TouchableOpacity style={styles.iconButton} onPress={onInfo}>
      <Ionicons name="settings-outline" size={24} color="#fff" />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  topControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  titleContainer: {
    alignItems: "center",
    flex: 1,
  },
  appTitle: {
    color: "#66DF98",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(102, 223, 152, 0.35)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#66DF98",
    marginRight: 6,
  },
  statusText: {
    color: "#E6F8E8",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
  },
});

export default CameraHeader;
