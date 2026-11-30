import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";

import api from "@/constants/api";
import { getWasteCategoriesAPI } from "@/services/waste.service";
import { getNearbyCollectionPosts } from "@/services/collection_post.service";

import HeaderGreeting from "@/components/home/HeaderGreeting";
import SearchBar from "@/components/home/SearchBar";
import ActionCards from "@/components/home/ActionCards";
import UserStats from "@/components/home/UserStats";
import WasteCategories from "@/components/home/WasteCategories";
import NearbyTrash from "@/components/home/NearbyTrash";
import ScrapPriceSection from "@/components/home/ScrapPriceSection";
import NearbyMapPreview from "@/components/home/NearbyMapPreview";
import EcoTips from "@/components/home/EcoTips";
import GreenVietnamBanner from "@/components/home/GreenVietnamBanner";
import EcoSortCTA from "@/components/home/EcoSortCTA";
import styles from "@/styles/home.styles";

type WasteCategory = {
  id: string | number;
  name?: string;
  name_vi?: string | null;
  category_name_vi?: string | null;
  display_name?: string | null;
  description?: string | null;
  items?: {
    id: string | number;
    name: string;
    name_vi?: string | null;
    display_name?: string | null;
    image_url?: string | null;
  }[];
};

function unwrapArray(response: any): any[] {
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
}

export default function HomeScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [homeData, setHomeData] = useState<any>(null);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [nearbyPosts, setNearbyPosts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationMessage, setLocationMessage] = useState<string | null>(null);

  const fetchHomeData = useCallback(async () => {
    try {
      const response = await api.get("/home");
      setHomeData(response.data?.data ?? null);
    } catch (error) {
      console.warn("Không thể tải dữ liệu trang chủ:", error);
      setHomeData(null);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await getWasteCategoriesAPI();
      const rows = unwrapArray(response);
      setCategories(
        rows.filter(
          (item) =>
            item?.id != null &&
            Boolean(
              item?.category_name_vi ||
                item?.display_name ||
                item?.name_vi ||
                item?.name,
            ),
        ),
      );
    } catch (error) {
      console.warn("Không thể tải danh mục rác:", error);
      setCategories([]);
    }
  }, []);

  const fetchNearbyPosts = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        setLocationMessage("Cấp quyền vị trí để xem bài đăng thu gom gần bạn.");
        setNearbyPosts([]);
        return;
      }

      const current = await Location.getCurrentPositionAsync({});
      const response = await getNearbyCollectionPosts(
        current.coords.latitude,
        current.coords.longitude,
      );

      setNearbyPosts(unwrapArray(response));
      setLocationMessage(null);
    } catch (error) {
      console.warn("Không thể tải bài đăng gần vị trí:", error);
      setNearbyPosts([]);
      setLocationMessage("Chưa thể tải bài đăng theo vị trí hiện tại.");
    }
  }, []);

  const loadHome = useCallback(async () => {
    await Promise.all([fetchHomeData(), fetchCategories(), fetchNearbyPosts()]);
  }, [fetchHomeData, fetchCategories, fetchNearbyPosts]);

  useEffect(() => {
    void (async () => {
      try {
        await loadHome();
      } finally {
        setLoading(false);
      }
    })();
  }, [loadHome]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHome();
    } finally {
      setRefreshing(false);
    }
  }, [loadHome]);

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase("vi-VN");

  const visibleCategories = useMemo(() => {
    if (!normalizedQuery) return categories;

    return categories.filter((category) => {
      const categoryName =
        category.category_name_vi ||
        category.display_name ||
        category.name_vi ||
        category.name ||
        "";
      const categoryMatch = categoryName
        .toLocaleLowerCase("vi-VN")
        .includes(normalizedQuery);

      const itemMatch = category.items?.some((item) =>
        item.name?.toLocaleLowerCase("vi-VN").includes(normalizedQuery),
      );

      return categoryMatch || itemMatch;
    });
  }, [categories, normalizedQuery]);

  const visiblePosts = useMemo(() => {
    if (!normalizedQuery) return nearbyPosts;

    return nearbyPosts.filter((post) =>
      [post.title, post.waste_type, post.address, post.description]
        .filter(Boolean)
        .some((value) =>
          String(value).toLocaleLowerCase("vi-VN").includes(normalizedQuery),
        ),
    );
  }, [nearbyPosts, normalizedQuery]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#28734D" />
        <Text style={styles.loadingText}>Đang tải EcoSort...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#28734D"
          />
        }
      >
        <HeaderGreeting user={homeData?.user} />
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} />
        <ActionCards />
        <GreenVietnamBanner />

        {/* Danh mục rác dạng lưới */}
        <WasteCategories
          categories={visibleCategories}
          onSeeAll={() => router.push("/(tabs)/scan_home")}
          onCategoryPress={(category) =>
            router.push({
              pathname: "/(tabs)/scan_home",
              params: { categoryId: String(category.id) },
            })
          }
        />

        <NearbyTrash
          bins={visiblePosts}
          locationMessage={locationMessage}
          categories={categories}
        />

        {/* Các khu vực chưa có dữ liệu thật vẫn chỉ hiển thị placeholder */}
        <UserStats stats={homeData?.stats} />
        <ScrapPriceSection />
        <NearbyMapPreview />
        <EcoTips tips={Array.isArray(homeData?.tips) ? homeData.tips : []} />

        {/* Banner cuối trang */}
        <EcoSortCTA
          backgroundImage={require("@/assets/images/phongcanh.jpg")}
          onPress={() => router.push("/collection_post")}
        />

        <View style={styles.bottomNote}>
          <Ionicons name="leaf-outline" size={15} color="#71816E" />
          <Text style={styles.bottomNoteText}>
            Mỗi hành động nhỏ tạo nên thay đổi xanh.
          </Text>
        </View>
      </ScrollView>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Quét rác bằng AI"
        style={styles.fab}
        activeOpacity={0.88}
        onPress={() => router.push("/camera")}
      >
        <Ionicons name="scan-outline" size={27} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
