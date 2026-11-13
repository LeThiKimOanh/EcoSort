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
  TextInput,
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
    display_name?: string;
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
  const [itemSearch, setItemSearch] = useState("");
  const [imageError, setImageError] = useState(false);

  const handleSelectItem = (item: WasteItem) => {
    console.log("[ItemDetailModal] Selected item:", item.name);
    console.log("[ItemDetailModal] Image URL:", item.image_url);

    // Start loading for the newly selected item. Do not rely on onLoadStart,
    // which can arrive late and turn the spinner back on after the image loads.
    setImageLoading(Boolean(item.image_url));
    setImageError(false);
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
              {category.display_name || translateCategoryName(category.name)}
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

      {/* Search + items list */}
      <View style={styles.itemsContainer}>
        <View style={styles.listHeading}>
          <View>
            <Text style={styles.itemsLabel}>Vật liệu trong danh mục</Text>
            <Text style={styles.itemsSubtitle}>
              Chọn một loại rác để xem cách xử lý
            </Text>
          </View>
          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>{category.items.length}</Text>
          </View>
        </View>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color="#6C8A7C" />
          <TextInput
            value={itemSearch}
            onChangeText={setItemSearch}
            placeholder="Tìm loại rác..."
            placeholderTextColor="#8A9B92"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {itemSearch.length > 0 && (
            <TouchableOpacity
              onPress={() => setItemSearch("")}
              accessibilityLabel="Xóa tìm kiếm"
            >
              <Ionicons name="close-circle" size={18} color="#8A9B92" />
            </TouchableOpacity>
          )}
        </View>
        {category.items.filter((item) =>
          translateItemName(item.name)
            .toLowerCase()
            .includes(itemSearch.trim().toLowerCase()),
        ).length > 0 ? (
          category.items
            .filter((item) =>
              translateItemName(item.name)
                .toLowerCase()
                .includes(itemSearch.trim().toLowerCase()),
            )
            .map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.itemListCard}
                activeOpacity={0.7}
                onPress={() => handleSelectItem(item)}
              >
                <View style={styles.itemListContent}>
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.itemThumb}
                    />
                  ) : (
                    <View
                      style={[
                        styles.cardLeftIcon,
                        { backgroundColor: categoryBgColor || "#E7F5EF" },
                      ]}
                    >
                      <Ionicons
                        name="leaf-outline"
                        size={22}
                        color={categoryIconColor || COLORS.primary}
                      />
                    </View>
                  )}
                  <View style={styles.itemNameContainer}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {translateItemName(item.name)}
                    </Text>
                    <Text style={styles.itemHint} numberOfLines={1}>
                      {item.description ||
                        item.note ||
                        (item.is_recyclable
                          ? "Có thể tái chế"
                          : "Xem hướng dẫn xử lý")}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        item.is_recyclable
                          ? styles.statusBadgeGreen
                          : styles.statusBadgeNeutral,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={
                          item.is_recyclable ? "recycle" : "information-outline"
                        }
                        size={13}
                        color={item.is_recyclable ? "#087A55" : "#64756D"}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          !item.is_recyclable && styles.statusTextNeutral,
                        ]}
                      >
                        {item.is_recyclable ? "Tái chế được" : "Cần phân loại"}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.chevronWrapper}>
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>
            ))
        ) : (
          <View style={styles.emptyWrapper}>
            <Ionicons name="search-outline" size={32} color="#94A3B8" />
            <Text style={styles.emptyText}>
              {itemSearch.trim()
                ? "Không tìm thấy loại rác phù hợp"
                : "Chưa có mục rác trong danh mục này"}
            </Text>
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
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBackToList}
        activeOpacity={0.8}
      >
        <Ionicons name="chevron-back" size={18} color="#087A55" />
        <Text style={styles.backButtonText}>Quay lại danh sách</Text>
      </TouchableOpacity>

      {/* Hero: ưu tiên ảnh thật từ API, không tự tạo ảnh/dữ liệu */}
      <View style={styles.detailHero}>
        {selectedItem?.image_url && !imageError ? (
          <View style={styles.heroImageWrap}>
            <Image
              key={selectedItem.id}
              source={{ uri: selectedItem.image_url }}
              style={styles.heroImage}
              resizeMode="cover"
              onLoad={() => {
                console.log("[Image] Loaded:", selectedItem.name);
                setImageLoading(false);
                setImageError(false);
              }}
              onLoadEnd={() => {
                // Fallback: remove the overlay whenever the loading request ends.
                setImageLoading(false);
              }}
              onError={(event) => {
                console.log("[Image] Error:", event.nativeEvent.error);
                setImageLoading(false);
                setImageError(true);
              }}
            />

            {imageLoading && (
              <View style={styles.imageLoading}>
                <ActivityIndicator size="small" color="#087A55" />
                <Text style={styles.emptyImageText}>Đang tải ảnh...</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.heroImageMissing}>
            <Ionicons name="image-outline" size={34} color="#8BA99A" />
            <Text style={styles.emptyImageText}>
              {selectedItem?.image_url
                ? "Không thể tải ảnh minh họa"
                : "Chưa có hình ảnh minh họa"}
            </Text>
          </View>
        )}
        <View style={styles.heroInfo}>
          <Text style={styles.detailEyebrow}>THÔNG TIN VẬT LIỆU</Text>
          <Text style={styles.itemDetailTitle}>
            {translateItemName(selectedItem?.name)}
          </Text>
          <View style={styles.detailBadgeRow}>
            <View
              style={[
                styles.recyclableBadgeDetail,
                !selectedItem?.is_recyclable && styles.notRecyclableBadge,
              ]}
            >
              <MaterialCommunityIcons
                name={
                  selectedItem?.is_recyclable
                    ? "recycle"
                    : "information-outline"
                }
                size={15}
                color="#FFFFFF"
              />
              <Text style={styles.recyclableTextDetail}>
                {selectedItem?.is_recyclable
                  ? "Có thể tái chế"
                  : "Cần phân loại"}
              </Text>
            </View>
            <View style={styles.categoryMiniBadge}>
              <Text style={styles.categoryMiniBadgeText}>
                {category?.display_name ||
                  translateCategoryName(category?.name)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {!!selectedItem?.description && (
        <View style={styles.detailSectionCard}>
          <View style={styles.detailSectionHeading}>
            <View style={styles.detailSectionIcon}>
              <Ionicons
                name="document-text-outline"
                size={19}
                color="#087A55"
              />
            </View>
            <View style={styles.detailSectionHeadingText}>
              <Text style={styles.detailSectionTitle}>Về loại rác này</Text>
              <Text style={styles.detailSectionCaption}>Mô tả vật liệu</Text>
            </View>
          </View>
          <Text style={styles.detailBodyText}>{selectedItem.description}</Text>
        </View>
      )}

      {!!selectedItem?.disposal_instruction && (
        <View style={styles.detailSectionCard}>
          <View style={styles.detailSectionHeading}>
            <View
              style={[styles.detailSectionIcon, { backgroundColor: "#E8F5EC" }]}
            >
              <Ionicons name="leaf-outline" size={19} color="#087A55" />
            </View>
            <View style={styles.detailSectionHeadingText}>
              <Text style={styles.detailSectionTitle}>Hướng dẫn xử lý</Text>
              <Text style={styles.detailSectionCaption}>
                Các bước cần thực hiện
              </Text>
            </View>
          </View>
          {selectedItem.disposal_instruction
            .split(/\r?\n|[•‑–—\u2022]+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((instruction, index) => (
              <View
                key={`${index}-${instruction}`}
                style={styles.instructionItem}
              >
                <View style={styles.instructionBullet}>
                  <Text style={styles.bulletNumber}>{index + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
        </View>
      )}

      {!!selectedItem?.note && (
        <View style={styles.noteCard}>
          <Ionicons
            name="information-circle-outline"
            size={21}
            color="#8A6B25"
          />
          <View style={styles.noteTextWrap}>
            <Text style={styles.noteTitle}>Lưu ý</Text>
            <Text style={styles.detailBodyText}>{selectedItem.note}</Text>
          </View>
        </View>
      )}

      <View style={styles.detailSectionCard}>
        <View style={styles.detailSectionHeading}>
          <View style={styles.detailSectionIcon}>
            <Ionicons name="folder-open-outline" size={19} color="#087A55" />
          </View>
          <View style={styles.detailSectionHeadingText}>
            <Text style={styles.detailSectionTitle}>Thuộc danh mục</Text>
            <Text style={styles.detailSectionCaption}>
              Phân loại trong EcoSort
            </Text>
          </View>
        </View>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {category?.display_name ||
              translateCategoryName(category?.name)}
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
            {selectedItem ? "Thông tin chi tiết" : "Danh sách mục rác"}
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
    backgroundColor: "#F5F7F8",
  },
  modalHeader: {
    minHeight: 58,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 30,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E9EEF0",
  },
  modalHeaderTitle: {
    fontSize: 19,
    fontWeight: "600",
    color: "#142033",
    letterSpacing: 0.3,
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#EEF2F6",
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 18,
    backgroundColor: "rgba(255,255,255,0.86)",
  },
  headerText: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
    color: "#172033",
    marginBottom: 5,
  },
  categoryDesc: {
    fontSize: 16,
    lineHeight: 23,
    color: "#3D4A5D",
    marginBottom: 12,
  },
  badgeWrapper: {
    flexDirection: "row",
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.88)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  itemCount: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "700",
    marginLeft: 7,
  },
  itemsContainer: {
    paddingHorizontal: 18,
    marginTop: 22,
  },
  listHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  itemsLabel: {
    fontSize: 19,
    fontWeight: "800",
    color: "#173C2D",
  },
  itemsSubtitle: {
    color: "#7A8C83",
    fontSize: 12,
    marginTop: 4,
  },
  totalBadge: {
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DFF3E9",
  },
  totalBadgeText: {
    color: "#087A55",
    fontSize: 14,
    fontWeight: "800",
  },
  searchBox: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2ECE6",
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    color: "#173C2D",
    fontSize: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  itemListCard: {
    minHeight: 104,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingVertical: 13,
    paddingHorizontal: 13,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E4ECE7",
    shadowColor: "#183B31",
    shadowOpacity: 0.045,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  itemListContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  cardLeftIcon: {
    width: 66,
    height: 66,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  itemThumb: {
    width: 66,
    height: 66,
    borderRadius: 18,
    marginRight: 13,
    backgroundColor: "#EEF4F0",
  },
  itemNameContainer: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    paddingRight: 7,
    minWidth: 0,
  },
  itemName: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "800",
    color: "#18372B",
    marginBottom: 3,
  },
  itemHint: {
    fontSize: 12,
    lineHeight: 17,
    color: "#7A8B82",
    marginBottom: 7,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 13,
  },
  statusBadgeGreen: {
    backgroundColor: "#E1F5E9",
  },
  statusBadgeNeutral: {
    backgroundColor: "#EFF2F0",
  },
  statusText: {
    fontSize: 10,
    color: "#087A55",
    fontWeight: "800",
    marginLeft: 4,
  },
  statusTextNeutral: {
    color: "#64756D",
  },
  chevronWrapper: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F0F4F7",
    justifyContent: "center",
    alignItems: "center",
  },
  recyclableBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
    marginLeft: 4,
  },
  recyclableText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 4,
  },
  emptyWrapper: {
    padding: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
  },
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 10,
    fontSize: 15,
  },
  detailContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 36,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    backgroundColor: "#E8EEF3",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  backButtonText: {
    marginLeft: 7,
    fontWeight: "700",
    color: COLORS.primary,
    fontSize: 15,
  },
  itemHeader: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E0E6EA",
    shadowColor: "#183B31",
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  itemHeaderTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  itemDetailTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: "#172033",
    flex: 1,
  },
  recyclableBadgeDetail: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  recyclableTextDetail: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 5,
  },
  imageContainer: {
    height: Math.min(width * 0.53, 330),
    borderRadius: 26,
    overflow: "hidden",
    marginBottom: 18,
    backgroundColor: "#EDF1F4",
    borderWidth: 1,
    borderColor: "#E0E6EA",
  },
  itemImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageLoading: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.75)",
  },
  emptyImageContainer: {
    height: 190,
    borderRadius: 26,
    backgroundColor: "#EEF2F5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#DDE5E9",
    borderStyle: "dashed",
  },
  emptyImageText: {
    marginTop: 10,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    padding: 22,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E0E6EA",
    shadowColor: "#183B31",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "800",
    marginBottom: 15,
    color: "#172033",
  },
  sectionContent: {
    color: "#536174",
    lineHeight: 29,
    fontSize: 18,
  },
  instructionItem: {
    flexDirection: "row",
    marginBottom: 16,
    alignItems: "flex-start",
  },
  instructionBullet: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    marginTop: 1,
    flexShrink: 0,
  },
  bulletNumber: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  instructionText: {
    flex: 1,
    color: "#536174",
    fontSize: 17,
    lineHeight: 26,
  },
  categoryBadge: {
    backgroundColor: "#E7F5F0",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  categoryBadgeText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 16,
  },
  detailHero: {
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E1ECE5",
    shadowColor: "#174C36",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  heroImageWrap: {
    height: Math.min(width * 0.62, 300),
    backgroundColor: "#EDF4EF",
  },
  heroImage: { width: "100%", height: "100%", resizeMode: "cover" },
  heroImageMissing: {
    height: 150,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF4EE",
  },
  heroInfo: { paddingHorizontal: 20, paddingTop: 17, paddingBottom: 20 },
  detailEyebrow: {
    color: "#729183",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  detailBadgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 13,
  },
  notRecyclableBadge: { backgroundColor: "#78877F" },
  categoryMiniBadge: {
    backgroundColor: "#EDF5F0",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  categoryMiniBadgeText: { color: "#386A55", fontSize: 12, fontWeight: "700" },
  aiLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 6,
  },
  aiLabelText: { color: "#547667", fontSize: 12 },
  detailSectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 23,
    padding: 19,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E5EEE8",
    shadowColor: "#174C36",
    shadowOpacity: 0.035,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  detailSectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  detailSectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#E5F5EC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  detailSectionHeadingText: { flex: 1 },
  detailSectionTitle: { fontSize: 17, fontWeight: "800", color: "#18372B" },
  detailSectionCaption: { fontSize: 11, color: "#83938A", marginTop: 3 },
  detailBodyText: { color: "#52645A", fontSize: 15, lineHeight: 24 },
  noteCard: {
    flexDirection: "row",
    gap: 11,
    backgroundColor: "#FFF8E7",
    borderColor: "#F2E5C5",
    borderWidth: 1,
    borderRadius: 20,
    padding: 17,
    marginBottom: 14,
  },
  noteTextWrap: { flex: 1 },
  noteTitle: {
    color: "#755A1F",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 5,
  },
  bottomSpacer: {
    height: 12,
  },
});

export default ItemDetailModal;
