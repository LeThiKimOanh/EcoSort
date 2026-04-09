import React from "react";
import { ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import HeaderGreeting from "@/components/home/HeaderGreeting";
import SearchBar from "@/components/home/SearchBar";
import QuickGuide from "@/components/home/QuickGuide";
import ActionCards from "@/components/home/ActionCards";
import UserStats from "@/components/home/UserStats";
import NearbyTrash from "@/components/home/NearbyTrash";
import EcoTips from "@/components/home/EcoTips";

import styles from "@/styles/home.styles";

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <HeaderGreeting />
        <SearchBar />
        <QuickGuide />
        <ActionCards />
        <UserStats />
        <NearbyTrash />
        <EcoTips />
      </ScrollView>

      <TouchableOpacity style={styles.fab}>
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
