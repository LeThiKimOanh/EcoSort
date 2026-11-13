import React from "react";
import { Image, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";
import categoryStyles from "@/styles/waste-categories.styles";

type Category = { id: string | number; name?: string; name_vi?: string | null; category_name_vi?: string | null; display_name?: string | null; description?: string | null; items?: Array<{ id: string | number; name: string; image_url?: string | null }> };
type Props = { categories: Category[] };

const getCategoryDisplayName = (category: Category) =>
  category.category_name_vi ||
  category.display_name ||
  category.name_vi ||
  category.name ||
  "";

const iconForCategory = (name: string): keyof typeof MaterialCommunityIcons.glyphMap => {
  const value = name.toLocaleLowerCase("vi-VN");
  if (value.includes("nhựa")) return "bottle-soda-outline";
  if (value.includes("giấy") || value.includes("carton")) return "newspaper-variant-outline";
  if (value.includes("kim loại") || value.includes("sắt") || value.includes("nhôm")) return "tools";
  if (value.includes("thủy tinh") || value.includes("kính")) return "bottle-wine-outline";
  if (value.includes("hữu cơ")) return "leaf";
  if (value.includes("điện tử") || value.includes("pin")) return "battery-medium";
  return "recycle";
};

export default function WasteCategories({ categories }: Props) {
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View><Text style={styles.sectionTitle}>Danh mục phế liệu phổ biến</Text></View>
        <View style={categoryStyles.categorySeeAll}><Text style={categoryStyles.categorySeeAllText}>Xem tất cả</Text><Ionicons name="arrow-forward" size={14} color="#28583D" /></View>
      </View>
      {categories.length === 0 ? (
        <View style={styles.sectionEmptyCard}><View style={styles.emptyIconCircle}><MaterialCommunityIcons name="recycle" size={25} color="#71956D" /></View><Text style={styles.emptyTitle}>Danh mục sẽ hiển thị tại đây</Text><Text style={styles.emptyDescription}>Chưa tải được dữ liệu danh mục từ hệ thống.</Text></View>
      ) : (
        <View style={categoryStyles.categoryGrid}>
          {categories.map((category, index) => {
            const image = category.items?.find((item) => item.image_url)?.image_url;
            const categoryName = getCategoryDisplayName(category);
            return <View key={String(category.id)} style={categoryStyles.categoryCardGrid}>
              <View style={[categoryStyles.categoryImageWrap, index % 2 === 0 ? categoryStyles.categoryImageGreen : categoryStyles.categoryImageCream]}>
                {image ? <Image source={{ uri: image }} style={categoryStyles.categoryImage} resizeMode="cover" /> : <MaterialCommunityIcons name={iconForCategory(categoryName)} size={34} color="#376B4A" />}
              </View>
              <Text style={categoryStyles.categoryName} numberOfLines={2}>{categoryName}</Text>
              
            </View>;
          })}
        </View>
      )}
    </View>
  );
}
