import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
export default function MultiImageSection({ images, setImages }: any) {
  const pickImages = async () => {
    if (images.length >= 5) {
      Alert.alert("Đã đủ ảnh", "Bạn chỉ có thể tải tối đa 5 ảnh.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 5 - images.length,
      quality: 0.9,
    });
    if (result.canceled) return;
    setImages((prev: string[]) =>
      [...prev, ...result.assets.map((x) => x.uri)].slice(0, 5),
    );
  };
  return (
    <View style={s.card}>
      <View style={s.header}>
        <View style={s.heading}>
          <MaterialCommunityIcons
            name="image-outline"
            size={23}
            color="#078653"
          />
          <Text style={s.title}>Hình ảnh sản phẩm</Text>
        </View>
        <TouchableOpacity style={s.add} onPress={pickImages}>
          <MaterialCommunityIcons name="plus" size={18} color="#078653" />
          <Text style={s.addText}>Thêm ảnh</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={s.row}>
          {images.map((uri: string, index: number) => (
            <View key={`${uri}-${index}`} style={s.imageWrap}>
              <Image source={{ uri }} style={s.image} />
              <TouchableOpacity
                style={s.remove}
                onPress={() =>
                  setImages((prev: string[]) =>
                    prev.filter((_, i) => i !== index),
                  )
                }
              >
                <MaterialCommunityIcons name="close" size={14} color="#FFF" />
              </TouchableOpacity>
            </View>
          ))}
          {images.length < 5 ? (
            <TouchableOpacity style={s.addTile} onPress={pickImages}>
              <MaterialCommunityIcons
                name="camera-outline"
                size={25}
                color="#64748B"
              />
              <Text style={s.tileTitle}>Thêm ảnh</Text>
              <Text style={s.tileSub}>(Tối đa 5 ảnh)</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 23,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E8F4ED",
    shadowColor: "#14532D",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 8,
  },
  heading: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  title: { fontSize: 17, fontWeight: "800", color: "#172D35" },
  add: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E5F6EF",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 13,
  },
  addText: { color: "#078653", fontWeight: "800", fontSize: 12 },
  row: { flexDirection: "row", gap: 10 },
  imageWrap: { position: "relative" },
  image: {
    width: 118,
    height: 118,
    borderRadius: 15,
    backgroundColor: "#F1F5F9",
  },
  remove: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(15,23,42,.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  addTile: {
    width: 118,
    height: 118,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#B9C9D8",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FBFDFD",
  },
  tileTitle: {
    fontSize: 12,
    color: "#53677D",
    fontWeight: "700",
    marginTop: 4,
  },
  tileSub: { fontSize: 10, color: "#8090A3", marginTop: 2 },
});
