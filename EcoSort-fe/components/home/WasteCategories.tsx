import React from "react";
import { Image, Text, View, Pressable, FlatList } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import styles from "@/styles/home.styles";
import categoryStyles from "@/styles/waste-categories.styles";

type Category = {
  id: string | number;
  name?: string;
  name_vi?: string | null;
  category_name_vi?: string | null;
  display_name?: string | null;
  description?: string | null;
  items?: {
    id: string | number;
    name: string;
    image_url?: string | null;
  }[];
};

type Props = {
  categories: Category[];
  onSeeAll?: () => void;
  onCategoryPress?: (category: Category) => void;
};

const getCategoryDisplayName = (category: Category) =>
  category.category_name_vi ||
  category.display_name ||
  category.name_vi ||
  category.name ||
  "Danh mục khác";

const getCategoryIcon = (
  name: string,
): keyof typeof MaterialCommunityIcons.glyphMap => {
  const value = name.toLocaleLowerCase("vi-VN");

  if (value.includes("nhựa")) return "bottle-soda-outline";
  if (value.includes("giấy") || value.includes("carton"))
    return "newspaper-variant-outline";
  if (
    value.includes("kim loại") ||
    value.includes("sắt") ||
    value.includes("nhôm")
  )
    return "tools";
  if (value.includes("thủy tinh") || value.includes("kính"))
    return "bottle-wine-outline";
  if (value.includes("hữu cơ")) return "leaf";
  if (value.includes("điện tử") || value.includes("pin"))
    return "battery-medium";

  return "recycle";
};

const getCategoryTheme = (index: number) => {
  const themes = [
    { background: "#E7F6EC", icon: "#20834B", tag: "#D3EEDB" },
    { background: "#FFF4DE", icon: "#D58A20", tag: "#FBE8BD" },
    { background: "#E9F2FF", icon: "#3479D4", tag: "#D8E8FF" },
    { background: "#F2EAFE", icon: "#8852C9", tag: "#E7D9FA" },
  ];

  return themes[index % themes.length];
};

function CategoryCard({
  category,
  index,
  onPress,
}: {
  category: Category;
  index: number;
  onPress?: (category: Category) => void;
}) {
  const name = getCategoryDisplayName(category);
  const image = category.items?.find((item) => item.image_url)?.image_url;
  const theme = getCategoryTheme(index);
  const itemCount = category.items?.length;

  return (
    <Pressable
      style={({ pressed }) => [
        categoryStyles.categoryCard,
        pressed && categoryStyles.categoryCardPressed,
      ]}
      onPress={() => onPress?.(category)}
    >
      <View
        style={[
          categoryStyles.categoryImageWrap,
          { backgroundColor: theme.background },
        ]}
      >
        {image ? (
          <Image
            source={{ uri: image }}
            style={categoryStyles.categoryImage}
            resizeMode="cover"
          />
        ) : (
          <MaterialCommunityIcons
            name={getCategoryIcon(name)}
            size={45}
            color={theme.icon}
          />
        )}

        <View
          style={[
            categoryStyles.categoryIconBadge,
            { backgroundColor: theme.tag },
          ]}
        >
          <MaterialCommunityIcons
            name={getCategoryIcon(name)}
            size={17}
            color={theme.icon}
          />
        </View>
      </View>

      <View style={categoryStyles.categoryInfo}>
        <Text style={categoryStyles.categoryName} numberOfLines={1}>
          {name}
        </Text>

        <View style={categoryStyles.categoryBottomRow}>
          <Text style={categoryStyles.categoryDescription} numberOfLines={1}>
            {itemCount !== undefined
              ? `${itemCount} loại vật liệu`
              : "Khám phá vật liệu"}
          </Text>

          <Ionicons name="arrow-forward-circle" size={21} color={theme.icon} />
        </View>
      </View>
    </Pressable>
  );
}

export default function WasteCategories({
  categories,
  onSeeAll,
  onCategoryPress,
}: Props) {
  return (
    <View style={styles.sectionContainer}>
      <View style={categoryStyles.sectionHeading}>
        <View style={categoryStyles.headingLeft}>
          <View style={categoryStyles.headingIcon}>
            <MaterialCommunityIcons name="recycle" size={20} color="#16834A" />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Danh mục phế liệu</Text>

            <Text style={categoryStyles.sectionSubtitle}>
              Khám phá các loại vật liệu tái chế
            </Text>
          </View>
        </View>

        <Pressable
          style={categoryStyles.seeAllButton}
          onPress={onSeeAll}
          disabled={!onSeeAll}
        >
          <Text style={categoryStyles.seeAllText}>Xem tất cả</Text>
          <Ionicons name="arrow-forward" size={14} color="#16834A" />
        </Pressable>
      </View>

      {categories.length === 0 ? (
        <View style={styles.sectionEmptyCard}>
          <View style={styles.emptyIconCircle}>
            <MaterialCommunityIcons name="recycle" size={25} color="#71956D" />
          </View>

          <Text style={styles.emptyTitle}>Danh mục sẽ hiển thị tại đây</Text>

          <Text style={styles.emptyDescription}>
            Chưa tải được dữ liệu danh mục từ hệ thống.
          </Text>
        </View>
      ) : (
        <FlatList
          data={categories}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={categoryStyles.categoryList}
          ItemSeparatorComponent={() => (
            <View style={categoryStyles.categorySeparator} />
          )}
          renderItem={({ item, index }) => (
            <CategoryCard
              category={item}
              index={index}
              onPress={onCategoryPress}
            />
          )}
        />
      )}
    </View>
  );
}
