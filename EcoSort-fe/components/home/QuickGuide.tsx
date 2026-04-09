import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

const QuickGuide = () => (
  <View style={styles.sectionContainer}>
    <Text style={styles.sectionTitleSmall}>HƯỚNG DẪN NHANH</Text>

    <View style={styles.guideRow}>
      <TouchableOpacity style={styles.guideCard}>
        <View style={[styles.iconBox, { backgroundColor: "#E4F5ED" }]}>
          <Ionicons name="scan" size={20} color="#0A704F" />
        </View>
        <Text style={styles.guideCardTitle}>Cách quét rác</Text>
        <Text style={styles.guideCardDesc}>
          Chụp ảnh để biết loại rác & cách xử lý.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.guideCard}>
        <View style={[styles.iconBox, { backgroundColor: "#E4F0FF" }]}>
          <Feather name="truck" size={20} color="#0066FF" />
        </View>
        <Text style={styles.guideCardTitle}>Đặt lịch thu gom</Text>
        <Text style={styles.guideCardDesc}>
          Gom rác tại nhà với vài thao tác đơn giản.
        </Text>
      </TouchableOpacity>
    </View>
  </View>
);

export default QuickGuide;