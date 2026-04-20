import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

const Header = () => (
  <View style={styles.headerContainer}>
    {/* <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
      <Feather name="arrow-left" size={24} color="#1A1A1A" />
    </TouchableOpacity> */}
    <Text style={styles.headerTitle}>Hướng dẫn phân loại</Text>
    <TouchableOpacity style={styles.headerButton}>
      <Feather name="help-circle" size={24} color="#666" />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0A704F",
  },
});

export default Header;
