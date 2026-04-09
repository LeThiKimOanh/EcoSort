import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

const HeaderGreeting = () => (
  <View style={styles.headerContainer}>
    <View style={styles.topBar}>
      <View style={styles.logoContainer}>
        <Ionicons name="leaf-outline" size={24} color="#0A704F" />
        <Text style={styles.logoText}>GreenLife</Text>
      </View>
      <TouchableOpacity>
        <Ionicons name="notifications-outline" size={24} color="#0A704F" />
      </TouchableOpacity>
    </View>

    <View style={styles.greetingRow}>
      <View style={styles.greetingTextContainer}>
        <Text style={styles.welcomeTitle}>Chào buổi sáng, Kim Oanh! 👋</Text>
        <Text style={styles.welcomeSubtitle}>
          Hôm nay bạn muốn làm gì để cứu Trái Đất?
        </Text>
      </View>
      <Image
        source={{ uri: "https://i.pravatar.cc/150?img=47" }}
        style={styles.avatar}
      />
    </View>
  </View>
);

export default HeaderGreeting;
