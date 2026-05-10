import React from "react";

import { View, Text, TouchableOpacity } from "react-native";

import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import styles from "@/styles/home.styles";

interface Props {
  actions?: any[];
}

export default function ActionCards({ actions = [] }: Props) {
  const router = useRouter();

  return (
    <View style={styles.sectionContainer}>
      <TouchableOpacity
        style={styles.aiCard}
        activeOpacity={0.9}
        onPress={() => router.push("/camera")}
      >
        <View style={styles.aiCardIcon}>
          <Ionicons name="scan" size={28} color="#fff" />
        </View>

        <MaterialCommunityIcons
          name="head-lightbulb-outline"
          size={60}
          color="rgba(255,255,255,0.1)"
          style={styles.aiCardBgIcon}
        />

        <Text style={styles.aiCardTitle}>Quét rác bằng AI</Text>

        <Text style={styles.aiCardSubtitle}>Chụp ảnh để phân loại rác</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.postCard}
        activeOpacity={0.9}
        onPress={() => router.push("/collection_post")}
      >
        <View style={styles.postCardIcon}>
          <Feather name="plus-square" size={24} color="#0A704F" />
        </View>

        <Text style={styles.postCardTitle}>Đăng rác thu gom</Text>

        <Text style={styles.postCardSubtitle}>
          Đăng rác để được thu gom nhanh
        </Text>
      </TouchableOpacity>
    </View>
  );
}
