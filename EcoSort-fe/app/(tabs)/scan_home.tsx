import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Header from "../../components/scan/Header";
import HeroBanner from "../../components/scan/HeroBanner";
import TrashTypesGrid from "../../components/scan/TrashTypesGrid";
import TipsList from "../../components/scan/TipsList";
import { router } from "expo-router";
export default function ScanHomeScreen() {
  return (
    
    <SafeAreaView style={styles.container}>
      <Header />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <HeroBanner />
        <TrashTypesGrid />
        <TipsList />
      </ScrollView>

      {/* Floating Action Button */}
      <View style={styles.floatingButtonContainer}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => router.push("/camera")}
        >
          <Ionicons
            name="camera-outline"
            size={20}
            color="#fff"
            style={styles.icon}
          />
          <Text style={styles.floatingButtonText}>Bắt đầu Quét rác</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },

  scrollContent: {
    paddingBottom: 120,
  },
  floatingButtonContainer: {
    position: "absolute",
    bottom: 90,
    width: "100%",
    alignItems: "center",
  },

  floatingButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    paddingVertical: 14,
    paddingHorizontal: 22,

    backgroundColor: "#0A704F",
    borderRadius: 999,

    shadowColor: "#0A704F",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 5,
  },

  icon: {
    marginRight: 6,
  },

  floatingButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
});
