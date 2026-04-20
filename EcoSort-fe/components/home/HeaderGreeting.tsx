import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";
import { getProfileAPI } from "@/services/auth.service";

interface User {
  id: number;
  full_name: string;
  email: string;
}

const HeaderGreeting = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await getProfileAPI();
        setUser(response.data.user);
      } catch (error) {
        console.error("Failed to fetch user profile:", error);
        
        setUser({ id: 0, full_name: "Người dùng", email: "" });
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Chào buổi sáng";
    if (hour < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  };

  if (loading) {
    return (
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
            <Text style={styles.welcomeTitle}>Đang tải...</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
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
          <Text style={styles.welcomeTitle}>
            {getGreeting()}, {user?.full_name}👋
          </Text>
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
};

export default HeaderGreeting;
