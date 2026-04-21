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
      <View style={[styles.header, { backgroundColor: categoryBgColor }]}>
        <View style={styles.headerContent}>
          {categoryIcon && (
            <View style={[styles.iconContainer, { backgroundColor: categoryBgColor }]}>
              <categoryIcon.IconFamily
                name={categoryIcon.icon}
                size={40}
                color={categoryIcon.iconColor}
              />
            </View>
          )}
          <View style={styles.headerText}>
            <Text style={styles.categoryTitle}>{category.name}</Text>
            {category.description && (
              <Text style={styles.categoryDesc}>{category.description}</Text>
            )}
            <Text style={styles.itemCount}>
              {category.items.length} mục rác
            </Text>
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
              onPress={() => handleSelectItem(item)}
            >
              <View style={styles.itemListContent}>
                <View style={styles.itemNameContainer}>
                  <Text style={styles.itemName}>{item.name}</Text>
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
                {item.ai_label && (
                  <Text style={styles.aiLabel}>AI: {item.ai_label}</Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.emptyText}>Không có mục rác nào</Text>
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
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBackToList}
      >
        <Ionicons name="chevron-back" size={24} color="#0A704F" />
        <Text style={styles.backButtonText}>Quay lại</Text>
      </TouchableOpacity>

      {/* Item Header */}
      <View style={styles.itemHeader}>
        <View style={styles.itemHeaderTop}>
          <Text style={styles.itemDetailTitle}>{selectedItem?.name}</Text>
          {selectedItem?.is_recyclable && (
            <View style={styles.recyclableBadgeDetail}>
              <MaterialCommunityIcons
                name="recycle"
                size={14}
                color="#fff"
              />
              <Text style={styles.recyclableTextDetail}>Tái chế được</Text>
            </View>
          )}
        </View>
        {selectedItem?.ai_label && (
          <View style={styles.aiLabelContainer}>
            <Ionicons name="sparkles" size={16} color="#FF9500" />
            <Text style={styles.aiLabelDetail}>{selectedItem.ai_label}</Text>
          </View>
        )}
      </View>

      {/* Image */}
      {selectedItem?.image_url && (
        <View style={styles.imageContainer}>
          {imageLoading && (
            <View style={styles.imageLoading}>
              <ActivityIndicator size="large" color="#0A704F" />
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
      )}

      {/* Description */}
      {selectedItem?.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mô tả</Text>
          <Text style={styles.sectionContent}>{selectedItem.description}</Text>
        </View>
      )}

      {/* Disposal Instruction */}
      {selectedItem?.disposal_instruction && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hướng dẫn xử lý</Text>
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
          <Text style={styles.sectionTitle}>Ghi chú</Text>
          <Text style={styles.sectionContent}>{selectedItem.note}</Text>
        </View>
      )}

      {/* Category Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thuộc danh mục</Text>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{category?.name}</Text>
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
          >
            <Ionicons
              name={selectedItem ? "chevron-back" : "close"}
              size={24}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EFEFEF",
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  closeButton: {
    padding: 8,
  },
  
  // List View Styles
  listContent: {
    paddingTop: 0,
    paddingBottom: 20,
  },
  header: {
    padding: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  categoryDesc: {
    fontSize: 13,
    color: "#666",
    marginBottom: 8,
  },
  itemCount: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  itemsContainer: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  itemsLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 12,
  },
  itemListCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemListContent: {
    flex: 1,
  },
  itemNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1A1A",
    flex: 1,
  },
  recyclableBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4ECDC4",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  recyclableText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 4,
  },
  aiLabel: {
    fontSize: 12,
    color: "#FF9500",
    fontWeight: "500",
  },
  emptyText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    marginVertical: 20,
  },

  // Detail View Styles
  detailContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0A704F",
    marginLeft: 4,
  },
  itemHeader: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemHeaderTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  itemDetailTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1A1A1A",
    flex: 1,
  },
  recyclableBadgeDetail: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4ECDC4",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 8,
  },
  recyclableTextDetail: {
    fontSize: 11,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 4,
  },
  aiLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  aiLabelDetail: {
    fontSize: 13,
    color: "#FF9500",
    fontWeight: "600",
    marginLeft: 6,
  },
  imageContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 16,
    height: 280,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageLoading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F5F5",
  },
  section: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 12,
  },
  sectionContent: {
    fontSize: 14,
    color: "#555",
    lineHeight: 22,
  },
  instructionItem: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-start",
  },
  instructionBullet: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E8F6F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  bulletNumber: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#0A704F",
  },
  instructionText: {
    fontSize: 14,
    color: "#555",
    lineHeight: 22,
    flex: 1,
  },
  categoryBadge: {
    backgroundColor: "#E8F6F1",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  categoryBadgeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0A704F",
  },
  bottomSpacer: {
    height: 20,
  },
});

export default ItemDetailModal;
