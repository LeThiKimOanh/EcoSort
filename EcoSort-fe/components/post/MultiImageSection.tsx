import React from "react";

import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import COLORS from "../../constants/colors";

export default function MultiImageSection({ images, setImages }: any) {
  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,

      allowsMultipleSelection: true,

      quality: 1,
    });

    if (result.canceled) return;

    const uris = result.assets.map((item) => item.uri);

    setImages([...images, ...uris]);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Hình ảnh sản phẩm</Text>

        <TouchableOpacity style={styles.addButton} onPress={pickImages}>
          <Text style={styles.addText}>+ Thêm ảnh</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          {images.map((image: string, index: number) => (
            <Image key={index} source={{ uri: image }} style={styles.image} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 20,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
  },

  addButton: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },

  addText: {
    color: COLORS.primary,
    fontWeight: "700",
  },

  row: {
    flexDirection: "row",
    gap: 12,
  },

  image: {
    width: 140,
    height: 140,
    borderRadius: 18,
  },
});
