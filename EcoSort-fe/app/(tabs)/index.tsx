// app/(tabs)/index.tsx

import React, { useEffect, useState, useCallback } from "react";

import {
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  View,
} from "react-native";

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

import api from "@/constants/api";

import { useRouter } from "expo-router";
import * as Location from "expo-location";
import { getNearbyCollectionPosts } from "@/services/collection_post.service";

export default function HomeScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [homeData, setHomeData] = useState<any>(null);
  const [nearbyPosts, setNearbyPosts] = useState<any[]>([]);

  const fetchHomeData = useCallback(async () => {
    try {
      const res = await api.get("/home");
      console.log("HOME DATA:", res.data);
      setHomeData(res.data.data);
    } catch (err) {
      console.log("HOME ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadNearbyPosts = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        console.log("Chưa được cấp quyền truy cập vị trí");
        return;
      }

      const location = await Location.getCurrentPositionAsync({});

      const { latitude, longitude } = location.coords;

      const res = await getNearbyCollectionPosts(latitude, longitude);

      setNearbyPosts(res.data || []);
    } catch (err) {
      console.log("NEARBY POSTS ERROR:", err);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchHomeData();
      void loadNearbyPosts();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchHomeData, loadNearbyPosts]);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);

      await Promise.all([fetchHomeData(), loadNearbyPosts()]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchHomeData, loadNearbyPosts]);

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            justifyContent: "center",

            alignItems: "center",
          },
        ]}
      >
        <ActivityIndicator size="large" color="#22C55E" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <HeaderGreeting user={homeData?.user} />
        <SearchBar />

        <QuickGuide guides={homeData?.guides || []} />
        <ActionCards actions={homeData?.actions || []} />
        <UserStats stats={homeData?.stats} />
        <NearbyTrash bins={nearbyPosts} />
        <EcoTips tips={homeData?.tips || []} />
      </ScrollView>
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.9}
        onPress={() => router.push("/camera")}
      >
        <Ionicons name="scan" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
