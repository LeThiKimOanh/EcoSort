import React from "react";
import { View, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";


const SearchBar = () => (
  <View style={styles.searchContainer}>
    <Ionicons
      name="search-outline"
      size={20}
      color="#999"
      style={styles.searchIcon}
    />
    <TextInput
      placeholder="Tìm kiếm rác hoặc trạm thu gom..."
      style={styles.searchInput}
      placeholderTextColor="#999"
    />
  </View>
);

export default SearchBar;