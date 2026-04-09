import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import styles from "@/styles/home.styles";

const NearbyTrash = () => (
  <View style={styles.sectionContainer}>
    <View style={styles.nearbyHeader}>
      <Text style={styles.sectionTitleDark}>Rác gần bạn</Text>
      <TouchableOpacity>
        <Text style={styles.seeAllText}>Xem tất cả</Text>
      </TouchableOpacity>
    </View>

    <View style={styles.trashItem}>
      <Image
        source={{ uri: "https://picsum.photos/200" }}
        style={styles.trashImage}
      />

      <View style={styles.trashInfo}>
        <View style={styles.trashTagRow}>
          <View style={styles.tagBlue}>
            <Text style={styles.tagTextBlue}>NHỰA</Text>
          </View>
          <Text style={styles.timeText}>2 giờ trước</Text>
        </View>

        <Text style={styles.trashTitle} numberOfLines={1}>
          Thùng nhựa HDP...
        </Text>
        <Text style={styles.trashLocation}>
          Cách 500m • Quận 1
        </Text>
      </View>

      <TouchableOpacity style={styles.receiveButton}>
        <Text style={styles.receiveButtonText}>Nhận</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export default NearbyTrash;