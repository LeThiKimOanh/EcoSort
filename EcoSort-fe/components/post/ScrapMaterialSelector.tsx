import React, { useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ScrapMaterialPrice } from "../../services/scrap_material.service";

type Props = {
  materials: ScrapMaterialPrice[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  loading: boolean;
  error?: string;
  suggestedCategory?: string;
};

const getMaterialDisplayName = (item: ScrapMaterialPrice) =>
  item.name_vi?.trim() || item.display_name?.trim() || item.name;

export default function ScrapMaterialSelector({
  materials,
  selectedIds,
  onToggle,
  loading,
  error,
  suggestedCategory,
}: Props) {
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch] = useState("");

  const selectedMaterials = useMemo(
    () => materials.filter((item) => selectedIds.includes(item.id)),
    [materials, selectedIds],
  );

  const materialGroups = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    const groups = new Map<string, ScrapMaterialPrice[]>();

    materials
      .filter(
        (item) =>
          !query ||
          [
            item.name,
            item.name_vi,
            item.display_name,
            item.category_name,
          ].some((value) =>
            (value || "").toLocaleLowerCase("vi").includes(query),
          ),
      )
      .forEach((item) => {
        const category = item.category_name?.trim() || "Khác";
        const group = groups.get(category) || [];
        group.push(item);
        groups.set(category, group);
      });

    return Array.from(groups.entries());
  }, [materials, search]);

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <MaterialCommunityIcons name="recycle" size={23} color="#078653" />
        <Text style={styles.title}>
          Chọn loại vật liệu <Text style={styles.required}>(*)</Text>
        </Text>
      </View>

      {suggestedCategory ? (
        <View style={styles.suggestion}>
          <View style={styles.suggestionHeader}>
            <MaterialCommunityIcons
              name="scan-helper"
              size={17}
              color="#078653"
            />
            <Text style={styles.suggestionTitle}>Danh mục nhận diện được</Text>
          </View>
          <View style={styles.suggestionCategoryBox}>
            <MaterialCommunityIcons
              name="shape-outline"
              size={18}
              color="#087A45"
            />
            <Text style={styles.suggestionCategory}>{suggestedCategory}</Text>
          </View>
          <Text style={styles.helper}>
            Có thể chọn lại vật liệu nếu kết quả nhận diện chưa chính xác.
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        disabled={loading || materials.length === 0}
        style={styles.dropdown}
        onPress={() => {
          setSearch("");
          setModalVisible(true);
        }}
      >
        <Text style={styles.dropdownText}>
          {loading
            ? "Đang tải danh mục vật liệu..."
            : selectedIds.length
              ? `Đang chọn ${selectedIds.length} vật liệu`
              : "Chọn một hoặc nhiều vật liệu"}
        </Text>
        <MaterialCommunityIcons
          name="chevron-down"
          size={22}
          color="#078653"
        />
      </TouchableOpacity>

      {selectedMaterials.length > 0 ? (
        <View style={styles.selectedList}>
          {selectedMaterials.map((item) => (
            <View key={item.id} style={styles.selectedChip}>
              <Text numberOfLines={1} style={styles.selectedText}>
                {getMaterialDisplayName(item)}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Bỏ chọn ${getMaterialDisplayName(item)}`}
                onPress={() => onToggle(item.id)}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name="close-circle"
                  size={18}
                  color="#078653"
                />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!loading && !error && materials.length === 0 ? (
        <Text style={styles.helper}>Hiện chưa có vật liệu phế liệu.</Text>
      ) : null}
      {!loading && materials.length > 0 ? (
        <Text style={styles.helper}>Có thể chọn nhiều loại vật liệu.</Text>
      ) : null}

      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn vật liệu phế liệu</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Đóng danh sách vật liệu"
                onPress={() => setModalVisible(false)}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#52675C"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color="#718078"
              />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Tìm vật liệu hoặc danh mục"
                placeholderTextColor="#91A0B8"
                style={styles.searchInput}
              />
            </View>

            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              {materialGroups.length ? (
                materialGroups.map(([category, items]) => (
                  <View key={category} style={styles.group}>
                    <Text style={styles.groupTitle}>{category}</Text>
                    {items.map((item) => {
                      const selected = selectedIds.includes(item.id);
                      return (
                        <TouchableOpacity
                          key={item.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          style={styles.option}
                          onPress={() => onToggle(item.id)}
                        >
                          <View style={styles.optionDetails}>
                            <Text style={styles.optionText}>
                              {getMaterialDisplayName(item)}
                            </Text>
                            <Text style={styles.optionCategory}>
                              Danh mục: {item.category_name || "Khác"}
                            </Text>
                          </View>
                          <MaterialCommunityIcons
                            name={selected ? "checkbox-marked" : "checkbox-blank-outline"}
                            size={22}
                            color={selected ? "#078653" : "#91A0B8"}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))
              ) : (
                <Text style={styles.emptySearch}>
                  Không tìm thấy vật liệu phù hợp.
                </Text>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.doneButtonText}>
                Xong ({selectedIds.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 23,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E8F4ED",
    shadowColor: "#14532D",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    gap: 12,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  title: {
    flex: 1,
    color: "#172D35",
    fontSize: 17,
    fontWeight: "800",
  },
  required: {
    color: "#D14343",
    fontSize: 12,
    fontWeight: "600",
  },
  suggestion: {
    gap: 8,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#A8DEC0",
    backgroundColor: "#F0FBF4",
  },
  suggestionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  suggestionTitle: {
    color: "#286246",
    fontSize: 12,
    fontWeight: "800",
  },
  suggestionCategoryBox: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#9BD6B2",
    backgroundColor: "#DDF5E7",
  },
  suggestionCategory: {
    flex: 1,
    color: "#087A45",
    fontSize: 15,
    fontWeight: "900",
  },
  dropdown: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#CFE5D8",
    backgroundColor: "#F7FBF8",
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dropdownText: {
    flex: 1,
    color: "#315344",
    fontSize: 14,
    fontWeight: "600",
  },
  selectedList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  selectedChip: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingLeft: 10,
    paddingRight: 7,
    borderRadius: 18,
    backgroundColor: "#E7F7EF",
  },
  selectedText: {
    maxWidth: 220,
    color: "#075E3D",
    fontSize: 12,
    fontWeight: "700",
  },
  helper: {
    color: "#718078",
    fontSize: 12,
  },
  error: {
    color: "#B42318",
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 18,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  modalCard: {
    maxHeight: "85%",
    borderRadius: 22,
    padding: 16,
    backgroundColor: "#FFFFFF",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  modalTitle: {
    color: "#153B2D",
    fontSize: 18,
    fontWeight: "800",
  },
  searchBox: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: "#F2F6F4",
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    color: "#172D35",
    fontSize: 14,
  },
  list: {
    flexShrink: 1,
  },
  listContent: {
    paddingBottom: 8,
  },
  group: {
    marginBottom: 12,
  },
  groupTitle: {
    paddingVertical: 7,
    color: "#078653",
    fontSize: 13,
    fontWeight: "800",
  },
  option: {
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5ECE8",
  },
  optionText: {
    color: "#263B33",
    fontSize: 14,
    fontWeight: "700",
  },
  optionDetails: {
    flex: 1,
    gap: 2,
  },
  optionCategory: {
    color: "#718078",
    fontSize: 11,
  },
  emptySearch: {
    paddingVertical: 20,
    color: "#718078",
    textAlign: "center",
    fontSize: 13,
  },
  doneButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: "#078653",
  },
  doneButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
