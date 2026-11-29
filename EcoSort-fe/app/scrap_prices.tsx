import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import CollectionHeader from "@/components/collection/CollectionHeader";
import FadeIn from "@/components/collection/FadeIn";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "@/services/scrap_material.service";
import { COLLECTION } from "@/styles/collection.theme";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

// ─── Từ điển dịch sang tiếng Việt ───────────────────────────────────────────
const VIETNAMESE_NAMES: Record<string, string> = {
  "glass bottle": "Chai thủy tinh",
  battery: "Pin / Ắc quy",
  "electronic waste": "Rác thải điện tử (E-waste)",
  "aluminum foil": "Màng nhôm / Giấy bạc",
  "drink can": "Lon nhôm / Lon nước ngọt",
  "metal cap": "Nắp chai kim loại",
  "food waste": "Rác thực phẩm hữu cơ",
  cigarette: "Đầu lọc thuốc lá",
  cardboard: "Bìa carton cứng",
  carton: "Vỏ hộp carton / Hộp sữa",
  paper: "Giấy vụn / Sách báo cũ",
  "paper cup": "Cốc giấy / Ly giấy",
  "plastic bottle": "Chai nhựa (PET / HDPE)",
  "plastic bag": "Túi nilon / Túi nhựa",
  "plastic cup": "Cốc nhựa dùng 1 lần",
  "plastic wrapper": "Màng bọc / Bao bì nhựa",
  straw: "Ống hút nhựa",
  diaper: "Tã bỉm dùng 1 lần",
  "mixed trash": "Rác thải hỗn hợp",
};

const VIETNAMESE_CATEGORIES: Record<string, string> = {
  plastic: "Nhựa tái chế",
  metal: "Kim loại",
  paper: "Giấy & Carton",
  glass: "Thủy tinh",
  organic: "Hữu cơ",
  hazardous: "Rác nguy hại",
  other: "Khác",
};

function getVietnameseName(rawName: string): string {
  const key = (rawName || "").trim().toLowerCase();
  return VIETNAMESE_NAMES[key] || rawName;
}

function getVietnameseCategory(rawCat?: string | null): string {
  if (!rawCat) return "Phế liệu";
  const key = rawCat.trim().toLowerCase();
  return VIETNAMESE_CATEGORIES[key] || rawCat;
}

// ─── Category Icon & Color Metadata ──────────────────────────────────────────
type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

type CategoryMeta = {
  icon: IoniconName;
  color: string;
  bg: string;
  label: string;
};

const CATEGORY_STYLES: Record<string, CategoryMeta> = {
  metal: {
    icon: "hardware-chip-outline",
    color: "#B45309",
    bg: "#FEF3C7",
    label: "Kim loại",
  },
  paper: {
    icon: "document-text-outline",
    color: "#1D4ED8",
    bg: "#DBEAFE",
    label: "Giấy & Carton",
  },
  plastic: {
    icon: "cube-outline",
    color: "#059669",
    bg: "#D1FAE5",
    label: "Nhựa",
  },
  glass: {
    icon: "wine-outline",
    color: "#0284C7",
    bg: "#E0F2FE",
    label: "Thủy tinh",
  },
  hazardous: {
    icon: "flash-outline",
    color: "#DC2626",
    bg: "#FEE2E2",
    label: "Nguy hại",
  },
  organic: {
    icon: "leaf-outline",
    color: "#15803D",
    bg: "#DCFCE7",
    label: "Hữu cơ",
  },
  other: {
    icon: "trash-outline",
    color: "#6B7280",
    bg: "#F3F4F6",
    label: "Khác",
  },
};

function getCategoryMeta(cat?: string | null): CategoryMeta {
  if (cat) {
    const key = cat.trim().toLowerCase();
    if (CATEGORY_STYLES[key]) return CATEGORY_STYLES[key];
    for (const [k, v] of Object.entries(CATEGORY_STYLES)) {
      if (key.includes(k)) return v;
    }
  }
  return {
    icon: "leaf-outline",
    color: COLLECTION.green,
    bg: COLLECTION.greenPale,
    label: getVietnameseCategory(cat),
  };
}

// ─── Price Formatter ─────────────────────────────────────────────────────────
function formatVND(val: number | string | null | undefined): string | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 }).format(
    n * 1000,
  );
}

// ─── Animated Card Component ─────────────────────────────────────────────────
interface CardProps {
  item: ScrapMaterialPrice;
  index: number;
}

const ScrapCard = React.memo(function ScrapCard({ item, index }: CardProps) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 50, 400),
      useNativeDriver: true,
    }).start();
  }, [anim, index]);

  const meta = getCategoryMeta(item.category_name);
  const vnName = getVietnameseName(item.name);
  const vnCat = getVietnameseCategory(item.category_name);
  const isOriginalEn = vnName !== item.name;

  const minVnd = formatVND(item.min_price);
  const maxVnd = formatVND(item.max_price);

  let priceText = "Liên hệ";
  let hasPrice = false;
  if (minVnd && maxVnd) {
    priceText =
      minVnd === maxVnd ? `${minVnd} VND` : `${minVnd} – ${maxVnd} VND`;
    hasPrice = true;
  } else if (minVnd || maxVnd) {
    priceText = `${minVnd || maxVnd} VND`;
    hasPrice = true;
  }

  const imageUrl = item.display_image_url || item.image_url;

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.cardHeader}>
        {imageUrl ? (
          <Image
            source={{ uri: resolveAvatarDisplayUrl(imageUrl) }}
            style={styles.cardImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
            <Ionicons name={meta.icon} size={24} color={meta.color} />
          </View>
        )}

        <View style={styles.cardHeaderText}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {vnName}
          </Text>
          {isOriginalEn && (
            <Text style={styles.cardEnSubtitle} numberOfLines={1}>
              {item.name}
            </Text>
          )}
          <View style={styles.tagRow}>
            <View style={[styles.categoryPill, { backgroundColor: meta.bg }]}>
              <Text style={[styles.categoryPillText, { color: meta.color }]}>
                {vnCat}
              </Text>
            </View>
            {item.is_recyclable !== false ? (
              <View style={styles.recyclablePill}>
                <Ionicons name="checkmark-circle" size={11} color="#15803D" />
                <Text style={styles.recyclableText}>Có thể tái chế</Text>
              </View>
            ) : (
              <View style={styles.nonRecyclablePill}>
                <Ionicons
                  name="alert-circle-outline"
                  size={11}
                  color="#B91C1C"
                />
                <Text style={styles.nonRecyclableText}>Xử lý riêng</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Price section */}
      <View style={styles.priceRow}>
        <View style={styles.priceLabelWrap}>
          <Text style={styles.priceLabel}>GIÁ THU MUA DỰ KIẾN</Text>
          <Text style={styles.unitText}>
            Đơn vị tính:{" "}
            <Text style={styles.unitBold}>{item.unit || "kg"}</Text>
          </Text>
        </View>
        <View
          style={[
            styles.priceBox,
            hasPrice ? styles.priceBoxActive : styles.priceBoxContact,
          ]}
        >
          <Text
            style={[
              styles.priceValue,
              hasPrice ? styles.priceValueActive : styles.priceValueContact,
            ]}
          >
            {priceText}
          </Text>
          {hasPrice && (
            <Text style={styles.priceUnit}>/{item.unit || "kg"}</Text>
          )}
        </View>
      </View>
    </Animated.View>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ScrapPricesScreen() {
  const [data, setData] = useState<ScrapMaterialPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(false);
    try {
      const result = await getScrapMaterialPrices();
      setData(result || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getScrapMaterialPrices()
      .then((result) => {
        if (active) setData(result || []);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Unique categories translated
  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: { key: string; label: string }[] = [];
    for (const item of data) {
      if (item.category_name && !seen.has(item.category_name)) {
        seen.add(item.category_name);
        list.push({
          key: item.category_name,
          label: getVietnameseCategory(item.category_name),
        });
      }
    }
    return list;
  }, [data]);

  // Filter
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((item) => {
      const vnName = getVietnameseName(item.name).toLowerCase();
      const rawName = (item.name || "").toLowerCase();
      const vnCat = getVietnameseCategory(item.category_name).toLowerCase();
      const rawCat = (item.category_name || "").toLowerCase();

      const matchSearch =
        q === "" ||
        vnName.includes(q) ||
        rawName.includes(q) ||
        vnCat.includes(q) ||
        rawCat.includes(q);

      const matchCat =
        selectedCategory === null || item.category_name === selectedCategory;

      return matchSearch && matchCat;
    });
  }, [data, search, selectedCategory]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Bảng giá phế liệu"
        subtitle={
          data.length > 0
            ? `${data.length} loại phế liệu đang áp dụng thu mua`
            : "Bảng giá thu mua theo thị trường"
        }
        style={{ marginHorizontal: 0, borderRadius: 0 }}
        right={
          <Pressable
            style={styles.refreshBtn}
            onPress={() => fetchData(true)}
            disabled={loading || refreshing}
            accessibilityRole="button"
            accessibilityLabel="Làm mới bảng giá"
          >
            <Ionicons
              name="refresh-outline"
              size={19}
              color={refreshing ? COLLECTION.soft : COLLECTION.green}
            />
          </Pressable>
        }
      />

      <FadeIn>
        <View style={styles.searchContainer}>
          <View style={styles.searchWrap}>
            <Ionicons
              name="search-outline"
              size={17}
              color={COLLECTION.muted}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm theo tên phế liệu (nhôm, giấy, chai...)"
              placeholderTextColor={COLLECTION.soft}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={COLLECTION.soft}
                />
              </Pressable>
            )}
          </View>
        </View>
      </FadeIn>

      {categories.length > 0 && (
        <View style={styles.chipBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chipContent}
          >
            {/* Chip Tất cả */}
            <Pressable
              style={[
                styles.chip,
                selectedCategory === null && styles.chipActive,
              ]}
              onPress={() => setSelectedCategory(null)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === null && styles.chipTextActive,
                ]}
              >
                Tất cả
              </Text>
            </Pressable>

            {/* Chips từng danh mục */}
            {categories.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedCategory(active ? null : cat.key)}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Content Body ── */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLLECTION.green} />
          <Text style={styles.loadingText}>Đang tải bảng giá phế liệu...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <View style={styles.errorIconWrap}>
            <Ionicons name="cloud-offline-outline" size={32} color="#DC2626" />
          </View>
          <Text style={styles.emptyTitle}>Không thể tải dữ liệu</Text>
          <Text style={styles.emptySubtitle}>
            Vui lòng kiểm tra lại kết nối mạng và thử lại.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchData()}>
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={styles.retryText}>Thử lại ngay</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons
              name="search-outline"
              size={32}
              color={COLLECTION.green}
            />
          </View>
          <Text style={styles.emptyTitle}>Không tìm thấy phế liệu</Text>
          <Text style={styles.emptySubtitle}>
            Không có loại phế liệu nào khớp với tìm kiếm của bạn.
          </Text>
          <Pressable
            style={styles.clearSearchBtn}
            onPress={() => {
              setSearch("");
              setSelectedCategory(null);
            }}
          >
            <Text style={styles.clearSearchText}>Xóa bộ lọc</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <ScrapCard item={item} index={index} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchData(true)}
              tintColor={COLLECTION.green}
              colors={[COLLECTION.green]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },

  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
    borderWidth: 1,
    borderColor: COLLECTION.border,
  },

  // Search
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: COLLECTION.bg,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLLECTION.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.03,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
      },
      android: { elevation: 1 },
    }),
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLLECTION.text,
    paddingVertical: 0,
    height: "100%",
  },

  // Chips - FIXED: Sturdy height container, center alignment, never clipped
  chipBarWrapper: {
    height: 48,
    justifyContent: "center",
    backgroundColor: COLLECTION.bg,
    marginBottom: 4,
  },
  chipScroll: {
    flexGrow: 0,
    height: 44,
  },
  chipContent: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: COLLECTION.surface,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.03,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: { elevation: 1 },
    }),
  },
  chipActive: {
    backgroundColor: COLLECTION.green,
    borderColor: COLLECTION.green,
  },
  chipText: {
    fontSize: 13,
    color: COLLECTION.muted,
    fontWeight: "600",
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  // List
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  separator: {
    height: 12,
  },

  // Card
  card: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cardImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLLECTION.borderLight,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLLECTION.text,
    lineHeight: 20,
  },
  cardEnSubtitle: {
    fontSize: 11,
    color: COLLECTION.soft,
    marginTop: 1,
    fontWeight: "500",
    textTransform: "lowercase",
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  recyclablePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#DCFCE7",
  },
  recyclableText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#15803D",
  },
  nonRecyclablePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#FEE2E2",
  },
  nonRecyclableText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#B91C1C",
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLLECTION.border,
    marginVertical: 12,
  },

  // Price Row
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceLabelWrap: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLLECTION.soft,
    letterSpacing: 0.5,
  },
  unitText: {
    fontSize: 12,
    color: COLLECTION.muted,
    marginTop: 2,
  },
  unitBold: {
    fontWeight: "700",
    color: COLLECTION.text,
  },
  priceBox: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  priceBoxActive: {
    backgroundColor: COLLECTION.greenPale,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  priceBoxContact: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  priceValue: {
    fontSize: 15,
    fontWeight: "800",
  },
  priceValueActive: {
    color: COLLECTION.green,
  },
  priceValueContact: {
    color: "#D97706",
  },
  priceUnit: {
    fontSize: 11,
    color: COLLECTION.green,
    fontWeight: "600",
    marginLeft: 2,
  },

  // States
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    fontSize: 13,
    color: COLLECTION.muted,
    marginTop: 12,
    fontWeight: "500",
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLLECTION.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLLECTION.muted,
    textAlign: "center",
    lineHeight: 19,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLLECTION.green,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 16,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  clearSearchBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLLECTION.surface,
    borderWidth: 1,
    borderColor: COLLECTION.border,
  },
  clearSearchText: {
    fontSize: 13,
    color: COLLECTION.green,
    fontWeight: "600",
  },
});
