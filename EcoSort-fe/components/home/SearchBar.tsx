import React from "react";
import { TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

type Props = { value: string; onChangeText: (value: string) => void };

export default function SearchBar({ value, onChangeText }: Props) {
  return (
    <View style={styles.searchContainer}>
      <Ionicons name="search-outline" size={20} color="#71816E" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Tìm loại rác, bài đăng thu gom..."
        placeholderTextColor="#929B8F"
        style={styles.searchInput}
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel="Tìm kiếm loại rác hoặc bài đăng"
      />
      <View
        style={styles.searchFilterButton}
        accessibilityLabel="Biểu tượng bộ lọc tìm kiếm"
      >
        <Ionicons name="options-outline" size={19} color="#FFFFFF" />
      </View>
    </View>
  );
}
