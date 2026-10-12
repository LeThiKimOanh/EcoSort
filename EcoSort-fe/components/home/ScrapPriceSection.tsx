import React from "react";
import { Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

/** UI placeholder only: the current backend does not expose a scrap-price endpoint. */
export default function ScrapPriceSection() {
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View>
          <Text style={styles.sectionEyebrow}>THAM KHẢO TRƯỚC KHI ĐĂNG</Text>
          <Text style={styles.sectionTitle}>Giá phế liệu hôm nay</Text>
        </View>
        <MaterialCommunityIcons
          name="scale-balance"
          size={24}
          color="#71956D"
        />
      </View>
      <View style={styles.pricePlaceholder}>
        <View style={styles.priceIllustration}>
          <Ionicons name="pricetag-outline" size={28} color="#66835E" />
          <View style={styles.priceSparkle}>
            <Ionicons name="sparkles-outline" size={13} color="#66835E" />
          </View>
        </View>
        <View style={styles.pricePlaceholderText}>
          <Text style={styles.pricePlaceholderTitle}>
            Bảng giá sẽ được cập nhật tại đây
          </Text>
          <Text style={styles.pricePlaceholderDescription}>
            Hiện chưa có API dữ liệu giá phế liệu. Khi backend có dữ liệu, khu
            vực này sẽ hiển thị giá theo loại và đơn vị.
          </Text>
        </View>
      </View>
    </View>
  );
}
