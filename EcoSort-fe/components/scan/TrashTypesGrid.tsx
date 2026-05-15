import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { getWasteCategoriesAPI } from "../../services/waste.service";

interface WasteCategory {
  id: string;
  name: string;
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
  onCategoryPress?: (category: TrashType) => void;
}

const TrashTypesGrid: React.FC<TrashTypesGridProps> = ({ onCategoryPress }) => {
  const [types, setTypes] = useState<TrashType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWasteCategories = async () => {
      try {
        setLoading(true);
        const response = await getWasteCategoriesAPI();

        if (response.data.success && response.data.data) {
          const categories: WasteCategory[] = response.data.data;

          const displayTypes = categories.map((category, index) => {
            const itemNames =
              category.items && category.items.length > 0
                ? category.items.map((item) => item.name).join(", ")
                : "";

            const displayName =
              CATEGORY_VI_MAP[category.name?.toLowerCase()] || category.name;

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
                name: category.name,
                description: category.description,
                items: category.items || [],
              },
            };
          });

          setTypes(displayTypes);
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
  }, []);

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Các loại rác hỗ trợ</Text>
        {/* <TouchableOpacity>
          <Text style={styles.seeAllText}>XEM TẤT CẢ</Text>
        </TouchableOpacity> */}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0A704F" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : types.length > 0 ? (
        <View style={styles.gridContainer}>
          {types.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.gridCard}
              onPress={() => onCategoryPress?.(item)}
              activeOpacity={0.7}
            >
              <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
                <item.IconFamily
                  name={item.icon as any}
                  size={24}
                  color={item.iconColor}
                />
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {item.categoryDesc && (
                <Text style={styles.cardDesc}>{item.categoryDesc}</Text>
              )}
              {item.desc && <Text style={styles.cardDesc}>{item.desc}</Text>}
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Không có dữ liệu</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1A1A1A",
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#0A704F",
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridCard: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    minHeight: 140,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    color: "#666",
    lineHeight: 18,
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
  errorText: {
    color: "#D32F2F",
    fontSize: 14,
    fontWeight: "500",
  },
  emptyContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: "#999",
    fontSize: 14,
  },
});

export default TrashTypesGrid;
