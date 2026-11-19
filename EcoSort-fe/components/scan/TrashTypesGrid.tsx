import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Image,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { getWasteCategoriesAPI } from "../../services/waste.service";

interface WasteCategory {
  id: string;
  name?: string;
  name_vi?: string | null;
  category_name_vi?: string | null;
  display_name?: string | null;
  description: string;
  items: {
    id: string;
    name: string;
    note?: string;
    is_recyclable: boolean;
    ai_label?: string;
    disposal_instruction?: string;
    description?: string;
    image_url?: string;
  }[];
}

interface WasteItemDetail {
  id: string;
  name: string;
  is_recyclable: boolean;
  note?: string;
  ai_label?: string;
  disposal_instruction?: string;
  description?: string;
  image_url?: string;
}

interface TrashType {
  id: string;
  title: string;
  desc: string;
  items: string[];
  categoryDesc: string;
  icon: string;
  iconColor: string;
  bgColor: string;
  IconFamily: any;
  fullData?: {
    id: string;
    name: string;
    display_name: string;
    description?: string;
    items: WasteItemDetail[];
  };
}

const CATEGORY_VI_MAP: Record<string, string> = {
  plastic: "Nhựa",

  metal: "Kim loại",

  hazardous: "Rác gây hại",

  paper: "Giấy",

  glass: "Thủy tinh",

  cardboard: "Bìa carton",

  organic: "Hữu cơ",

  electronic: "Điện tử",

  trash: "Rác thải",

  other: "Khác",
};
const iconMapping: Record<string, any> = {
  Nhựa: {
    icon: "cup-water",
    iconColor: "#00A86B",
    bgColor: "#E8F6F1",
    IconFamily: MaterialCommunityIcons,
  },
  Giấy: {
    icon: "file-document-outline",
    iconColor: "#FF6B6B",
    bgColor: "#FFEBEB",
    IconFamily: MaterialCommunityIcons,
  },
  "Kim loại": {
    icon: "robot-industrial",
    iconColor: "#4D79FF",
    bgColor: "#EBF0FF",
    IconFamily: MaterialCommunityIcons,
  },
  "Hữu cơ": {
    icon: "leaf-outline",
    iconColor: "#D4A373",
    bgColor: "#FAEDDF",
    IconFamily: Ionicons,
  },
  Kính: {
    icon: "glass-wine",
    iconColor: "#00D4FF",
    bgColor: "#E0F7FF",
    IconFamily: MaterialCommunityIcons,
  },
  "Điện tử": {
    icon: "chip",
    iconColor: "#FF9500",
    bgColor: "#FFE8CC",
    IconFamily: MaterialCommunityIcons,
  },
};

const generateIconAndColorForCategory = (index: number) => {
  const categoryIcons = [
    {
      icon: "trash-can-outline",
      iconColor: "#FF6B6B",
      bgColor: "#FFE8E8",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "recycle",
      iconColor: "#4ECDC4",
      bgColor: "#E8F9F7",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "package-variant",
      iconColor: "#FFD93D",
      bgColor: "#FFF5CC",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "bottle-wine",
      iconColor: "#6BCB77",
      bgColor: "#E8F9F0",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "battery",
      iconColor: "#4D96FF",
      bgColor: "#E8F3FF",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "laptop",
      iconColor: "#A78BFA",
      bgColor: "#F3E8FF",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "lightbulb-outline",
      iconColor: "#F472B6",
      bgColor: "#FFE8F5",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "shoe-print",
      iconColor: "#14B8A6",
      bgColor: "#CCFBF1",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "spoon-sugar",
      iconColor: "#FB923C",
      bgColor: "#FFEDD5",
      IconFamily: MaterialCommunityIcons,
    },
    {
      icon: "dumpster",
      iconColor: "#8B5CF6",
      bgColor: "#F3E8FF",
      IconFamily: MaterialCommunityIcons,
    },
  ];
  return categoryIcons[index % categoryIcons.length];
};

interface TrashTypesGridProps {
  initialCategoryId?: string;
  onCategoryPress?: (category: TrashType) => void;
}

const TrashTypesGrid: React.FC<TrashTypesGridProps> = ({
  initialCategoryId,
  onCategoryPress,
}) => {
  const [types, setTypes] = useState<TrashType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "recyclable" | "organic" | "hazardous"
  >("all");

  useEffect(() => {
    const fetchWasteCategories = async () => {
      try {
        setLoading(true);
        const response = await getWasteCategoriesAPI();

        if (response.data.success && response.data.data) {
          const categories: WasteCategory[] = response.data.data;

          const displayTypes = categories.map((category, index) => {
            const categoryName =
              category.name ||
              category.display_name ||
              category.category_name_vi ||
              category.name_vi ||
              "";
            const itemNames =
              category.items && category.items.length > 0
                ? category.items.map((item) => item.name).join(", ")
                : "";

            const displayName =
              category.category_name_vi ||
              category.display_name ||
              category.name_vi ||
              CATEGORY_VI_MAP[categoryName.toLowerCase()] ||
              categoryName;

            const mapping = iconMapping[displayName];
            const iconData = mapping || generateIconAndColorForCategory(index);

            return {
              id: String(category.id),
              title: displayName,
              desc: itemNames,
              items: category.items?.map((item) => item.name) || [],
              categoryDesc: category.description,
              icon: iconData.icon,
              iconColor: iconData.iconColor,
              bgColor: iconData.bgColor,
              IconFamily: iconData.IconFamily,
              fullData: {
                id: String(category.id),
                name: categoryName,
                display_name: displayName,
                description: category.description,
                items: category.items || [],
              },
            };
          });

          setTypes(displayTypes);
          const initialCategory = displayTypes.find(
            (category) => category.id === initialCategoryId,
          );
          if (initialCategory) {
            onCategoryPress?.(initialCategory);
          }
          setError(null);
        }
      } catch (err: any) {
        console.error("Error fetching waste categories:", err);
        setError("Không thể tải danh sách loại rác");
        setTypes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchWasteCategories();
  }, [initialCategoryId, onCategoryPress]);

  const normalized = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\\u0300-\\u036f]/g, "")
      .toLowerCase();
  const filteredTypes = types.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      normalized(item.title).includes(normalized(search.trim())) ||
      item.items.some((name) =>
        normalized(name).includes(normalized(search.trim())),
      );
    const key = item.fullData?.name?.toLowerCase() || "";
    const matchesFilter =
      filter === "all" ||
      (filter === "recyclable" &&
        item.fullData?.items.some((waste) => waste.is_recyclable)) ||
      (filter === "organic" &&
        /organic|hữu cơ/i.test(`${key} ${item.title}`)) ||
      (filter === "hazardous" &&
        /hazard|nguy hại|gây hại|electronic/i.test(`${key} ${item.title}`));
    return matchesSearch && matchesFilter;
  });

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Các loại rác hỗ trợ</Text>
          <Text style={styles.sectionSubtitle}>
            Tìm loại rác để xem cách phân loại phù hợp
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={19} color="#789087" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm loại rác..."
          placeholderTextColor="#8A9B92"
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Tìm theo tên danh mục hoặc tên mục rác"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch("")}
            accessibilityLabel="Xóa tìm kiếm"
          >
            <Ionicons name="close-circle" size={18} color="#8A9B92" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {(
          [
            ["all", "Tất cả"],
            ["recyclable", "Có thể tái chế"],
            ["organic", "Hữu cơ"],
            ["hazardous", "Nguy hại"],
          ] as const
        ).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setFilter(key)}
            activeOpacity={0.8}
            style={[
              styles.filterChip,
              filter === key && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filter === key && styles.filterTextActive,
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0A704F" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : filteredTypes.length > 0 ? (
        <View style={styles.gridContainer}>
          {filteredTypes.map((item) => {
            const cover = item.fullData?.items.find(
              (waste) => !!waste.image_url,
            )?.image_url;
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.gridCard}
                onPress={() => onCategoryPress?.(item)}
                activeOpacity={0.85}
              >
                <View style={styles.coverWrap}>
                  {cover ? (
                    <Image
                      source={{ uri: cover }}
                      style={styles.coverImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.coverPlaceholder,
                        { backgroundColor: item.bgColor },
                      ]}
                    >
                      <Ionicons
                        name="image-outline"
                        size={26}
                        color={item.iconColor}
                      />
                      <Text style={styles.placeholderText}>
                        Chưa có ảnh minh họa
                      </Text>
                    </View>
                  )}
                  <View style={styles.recycleMark}>
                    <MaterialCommunityIcons
                      name="recycle"
                      size={17}
                      color="#13845B"
                    />
                  </View>
                </View>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>
                {!!item.categoryDesc && (
                  <Text style={styles.cardDesc} numberOfLines={1}>
                    {item.categoryDesc}
                  </Text>
                )}
                <View style={styles.cardFooter}>
                  <View style={styles.countPill}>
                    <Text style={styles.cardCount}>
                      {item.items.length} mục
                    </Text>
                  </View>
                  <View style={styles.arrowCircle}>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={28} color="#8A9B92" />
          <Text style={styles.emptyText}>Không tìm thấy loại rác phù hợp</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: { paddingHorizontal: 16, marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#173C2D",
    letterSpacing: -0.4,
  },
  sectionSubtitle: { color: "#788A80", fontSize: 12, marginTop: 4 },
  searchBox: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2ECE6",
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    color: "#173C2D",
    fontSize: 13,
    paddingVertical: 9,
    paddingHorizontal: 9,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 15,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#F0F4F1",
  },
  filterChipActive: { backgroundColor: "#087A55" },
  filterText: { color: "#64756D", fontSize: 11, fontWeight: "600" },
  filterTextActive: { color: "#FFFFFF" },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridCard: {
    width: "48.4%",
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    padding: 9,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E8EFEA",
    shadowColor: "#174C36",
    shadowOpacity: 0.035,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 1,
  },
  coverWrap: {
    width: "100%",
    height: 112,
    borderRadius: 15,
    overflow: "hidden",
    marginBottom: 10,
    backgroundColor: "#F0F5F1",
  },
  coverImage: { width: "100%", height: "100%" },
  coverPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  placeholderText: {
    color: "#72847A",
    fontSize: 9,
    marginTop: 5,
    textAlign: "center",
  },
  recycleMark: {
    position: "absolute",
    right: 7,
    top: 7,
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.94)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleRow: { flexDirection: "row", alignItems: "center", marginBottom: 3 },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: "800", color: "#18372B" },
  cardDesc: { fontSize: 10, color: "#7A8B82", lineHeight: 14, minHeight: 14 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 9,
  },
  countPill: {
    backgroundColor: "#EFF5F1",
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  cardCount: { color: "#557568", fontSize: 10, fontWeight: "700" },
  arrowCircle: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#087A55",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8E8",
    borderRadius: 12,
  },
  errorText: { color: "#D32F2F", fontSize: 14, fontWeight: "500" },
  emptyContainer: {
    paddingVertical: 28,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
  },
  emptyText: { color: "#718078", fontSize: 13 },
});

export default TrashTypesGrid;
