import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

interface WasteItem {
  id: string;
  name: string;
  is_recyclable: boolean;
  note?: string;
  ai_label?: string;
  disposal_instruction?: string;
  description?: string;
  image_url?: string;
}

interface ItemDetailModalProps {
  visible: boolean;
  category: {
    id: string;
    name: string;
    description?: string;
    items: WasteItem[];
  } | null;
  onClose: () => void;
  categoryIcon?: any;
  categoryIconColor?: string;
  categoryBgColor?: string;
}

const { width } = Dimensions.get("window");
const ITEM_NAME_VI: Record<string, string> = {
  // PLASTIC
  plastic: "Nhựa",
  "plastic bottle": "Chai nhựa",
  "plastic bag": "Túi nhựa",
  "plastic cup": "Cốc nhựa",
  "plastic wrapper": "Bao bì nhựa",
  straw: "Ống hút nhựa",

  // METAL
  metal: "Đồ kim loại",
  can: "Lon kim loại",
  "drink can": "Lon nước ngọt",
  "metal cap": "Nắp kim loại",
  "aluminum foil": "Giấy bạc",

  // PAPER
  paper: "Giấy",
  cardboard: "Bìa carton",
  carton: "Thùng carton",
  "paper cup": "Cốc giấy",

  // GLASS
  glass: "Thủy tinh",
  "glass bottle": "Chai thủy tinh",

  // ORGANIC
  organic: "Rác hữu cơ",
  food: "Thức ăn thừa",
  "food waste": "Rác thực phẩm",

  // ELECTRONIC
  battery: "Pin",
  "electronic waste": "Rác điện tử",

  // OTHER
  clothes: "Quần áo cũ",
  cigarette: "Tàn thuốc",
  diaper: "Tã lót",
  styrofoam: "Hộp xốp",
  "mixed trash": "Rác hỗn hợp",
  trash: "Rác khó tái chế",
};

const CATEGORY_NAME_VI: Record<string, string> = {
  plastic: "Nhựa",

  metal: "Kim loại",

  paper: "Giấy",

  glass: "Thủy tinh",

  cardboard: "Bìa carton",

  organic: "Rác hữu cơ",

  electronic: "Rác điện tử",

  hazardous: "Rác nguy hại",

  trash: "Rác thải",

  other: "Khác",
};
const translateItemName = (name?: string) => {
  if (!name) return "";

  return ITEM_NAME_VI[name.toLowerCase()] || name;
};

const translateCategoryName = (name?: string) => {
  if (!name) return "";

  return CATEGORY_NAME_VI[name.toLowerCase()] || name;
};
const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  visible,
  category,
  onClose,
  categoryIcon,
  categoryIconColor,
  categoryBgColor,
}) => {
  const [selectedItem, setSelectedItem] = useState<WasteItem | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  const handleSelectItem = (item: WasteItem) => {
    setSelectedItem(item);
  };

  const handleBackToList = () => {
    setSelectedItem(null);
  };

  if (!category) return null;

  const renderItemList = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: categoryBgColor || "#E8F6F1" },
        ]}
      >
        <View style={styles.headerContent}>
          {categoryIcon && (
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: categoryBgColor },
              ]}
            >
              <categoryIcon.IconFamily
                name={categoryIcon.icon}
                size={36}
                color={categoryIcon.iconColor}
              />
            </View>
          )}
          <View style={styles.headerText}>
            <Text style={styles.categoryTitle}>
              {translateCategoryName(category.name)}
            </Text>
            {category.description && (
              <Text style={styles.categoryDesc}>{category.description}</Text>
            )}
            <View style={styles.badgeWrapper}>
              <View style={styles.countBadge}>
                <Ionicons
                  name="cube-outline"
                  size={12}
                  color={COLORS.primary}
                />
                <Text style={styles.itemCount}>
                  {category.items.length} mục rác
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Items List */}
      <View style={styles.itemsContainer}>
        <Text style={styles.itemsLabel}>Danh sách các loại rác:</Text>
        {category.items.length > 0 ? (
          category.items.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.itemListCard}
              activeOpacity={0.7}
              onPress={() => handleSelectItem(item)}
            >
              <View style={styles.itemListContent}>
                <View
                  style={[
                    styles.cardLeftIcon,
                    { backgroundColor: categoryBgColor || "#E8F6F1" },
                  ]}
                >
                  <Ionicons
                    name="leaf-outline"
                    size={18}
                    color={categoryIconColor || COLORS.primary}
                  />
                </View>
                <View style={styles.itemNameContainer}>
                  <Text style={styles.itemName}>
                    {translateItemName(item.name)}
                  </Text>
                  {item.is_recyclable && (
                    <View style={styles.recyclableBadge}>
                      <MaterialCommunityIcons
                        name="recycle"
                        size={12}
                        color="#fff"
                      />
                      <Text style={styles.recyclableText}>Tái chế được</Text>
                    </View>
                  )}
                </View>
              </View>
              <View style={styles.chevronWrapper}>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={COLORS.primary}
                />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyWrapper}>
            <Ionicons name="alert-circle-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Không có mục rác nào</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderItemDetail = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.detailContent}
    >
      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={handleBackToList}>
        <Ionicons name="chevron-back" size={18} color="#0A704F" />
        <Text style={styles.backButtonText}>Quay lại</Text>
      </TouchableOpacity>

      {/* Item Header */}
      <View style={styles.itemHeader}>
        <View style={styles.itemHeaderTop}>
          <Text style={styles.itemDetailTitle}>
            {translateItemName(selectedItem?.name)}
          </Text>
          {selectedItem?.is_recyclable && (
            <View style={styles.recyclableBadgeDetail}>
              <MaterialCommunityIcons name="recycle" size={14} color="#fff" />
              <Text style={styles.recyclableTextDetail}>Tái chế được</Text>
            </View>
          )}
        </View>
      </View>

      {/* Image */}
      {selectedItem?.image_url ? (
        <View style={styles.imageContainer}>
          {imageLoading && (
            <View style={styles.imageLoading}>
              <ActivityIndicator size="small" color="#0A704F" />
            </View>
          )}
          <Image
            source={{ uri: selectedItem.image_url }}
            style={styles.itemImage}
            onLoadStart={() => setImageLoading(true)}
            onLoadEnd={() => setImageLoading(false)}
            onError={() => setImageLoading(false)}
          />
        </View>
      ) : (
        <View style={styles.emptyImageContainer}>
          <Ionicons name="image-outline" size={36} color="#94A3B8" />
          <Text style={styles.emptyImageText}>Không có hình ảnh minh họa</Text>
        </View>
      )}

      {/* Description */}
      {selectedItem?.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons
              name="document-text-outline"
              size={15}
              color={COLORS.primary}
            />{" "}
            Mô tả
          </Text>
          <Text style={styles.sectionContent}>{selectedItem.description}</Text>
        </View>
      )}

      {/* Disposal Instruction */}
      {selectedItem?.disposal_instruction && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons
              name="construct-outline"
              size={15}
              color={COLORS.primary}
            />{" "}
            Hướng dẫn xử lý
          </Text>
          {selectedItem.disposal_instruction
            .split(/\r?\n|•|‑|–|—|\u2022/)
            .map((line, index) => line.trim())
            .filter((line) => line)
            .map((instruction, index) => (
              <View key={index} style={styles.instructionItem}>
                <View style={styles.instructionBullet}>
                  <Text style={styles.bulletNumber}>{index + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
        </View>
      )}

      {/* Note */}
      {selectedItem?.note && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={COLORS.primary}
            />{" "}
            Ghi chú
          </Text>
          <Text style={styles.sectionContent}>{selectedItem.note}</Text>
        </View>
      )}

      {/* Category Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons
            name="folder-open-outline"
            size={15}
            color={COLORS.primary}
          />{" "}
          Thuộc danh mục
        </Text>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {translateCategoryName(category?.name)}
          </Text>
        </View>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header with Close Button */}
        <View style={styles.modalHeader}>
          <Text style={styles.modalHeaderTitle}>
            {selectedItem ? "Chi tiết mục rác" : "Danh sách mục rác"}
          </Text>
          <TouchableOpacity
            onPress={selectedItem ? handleBackToList : onClose}
            style={styles.closeButton}
            activeOpacity={0.7}
          >
            <Ionicons
              name={selectedItem ? "chevron-back" : "close"}
              size={20}
              color="#1A1A1A"
            />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {selectedItem ? renderItemDetail() : renderItemList()}
      </View>
    </Modal>
  );
};

const COLORS = {
  primary: "#0A704F",
  secondary: "#4ECDC4",
  background: "#F8FAFC",
  white: "#FFFFFF",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  lightGreen: "#E8F6F1",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // HEADER
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },

  // LIST
  listContent: {
    paddingBottom: 40,
  },
  header: {
    padding: 22,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    backgroundColor: "#fff",
  },
  headerText: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  categoryDesc: {
    fontSize: 12,
    color: "#334155",
    lineHeight: 16,
    marginBottom: 8,
  },
  badgeWrapper: {
    flexDirection: "row",
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  itemCount: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: "600",
    marginLeft: 6,
  },

  // ITEMS
  itemsContainer: {
    paddingHorizontal: 16,
    marginTop: 22,
  },
  itemsLabel: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 12,
    color: COLORS.textPrimary,
  },
  itemListCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemListContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  cardLeftIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemNameContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 6,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.textPrimary,
    flex: 1,
  },
  chevronWrapper: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  recyclableBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  recyclableText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 3,
  },
  emptyWrapper: {
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 8,
    fontSize: 13,
  },

  // DETAIL
  detailContent: {
    padding: 16,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    backgroundColor: "#E2E8F0",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  backButtonText: {
    marginLeft: 6,
    fontWeight: "600",
    color: COLORS.primary,
    fontSize: 12,
  },
  itemHeader: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemHeaderTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemDetailTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textPrimary,
    flex: 1,
  },
  recyclableBadgeDetail: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
  recyclableTextDetail: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
    marginLeft: 4,
  },

  // IMAGE
  imageContainer: {
    height: 190,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 16,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  itemImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.75)",
  },
  emptyImageContainer: {
    height: 140,
    borderRadius: 16,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
  },
  emptyImageText: {
    marginTop: 6,
    color: COLORS.textSecondary,
    fontSize: 12,
  },

  // SECTION
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
    color: COLORS.textPrimary,
  },
  sectionContent: {
    color: COLORS.textSecondary,
    lineHeight: 20,
    fontSize: 13,
  },

  // INSTRUCTION
  instructionItem: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "center",
  },
  instructionBullet: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  bulletNumber: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
  },
  instructionText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12.5,
  },
  categoryBadge: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  categoryBadgeText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 11,
  },
  bottomSpacer: {
    height: 20,
  },
});

export default ItemDetailModal;
