import React, { useState, useCallback, useMemo } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import {
  Heart,
  MessageCircle,
  Share2,
  MapPin,
  Clock3,
  Package,
  Truck,
  Plus,
  Search,
  SlidersHorizontal,
  Bookmark,
  Recycle,
  Leaf,
  FileText,
  Coins,
  AlertTriangle,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCollectionPosts,
  likeCollectionPost,
  shareCollectionPost,
  createCollectionOffer,
} from "../../services/collection_post.service";
import UserAvatar from "@/components/UserAvatar";
import { getWasteCategoriesAPI } from "@/services/waste.service";
import { useProfileContext } from "@/contexts/profile-context";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "../../services/scrap_material.service";
import { normalizeCollectionFlowStatus } from "@/utils/collection-status";

type CollectionPost = {
  id: string;
  full_name?: string;
  avatar_url?: string | null;
  avatar?: string | null;
  profile_image_url?: string | null;
  profile_picture?: string | null;
  user?: {
    avatar_url?: string | null;
    profile_image_url?: string | null;
    avatar?: string | null;
  };
  item_name?: string | null;
  item_name_vi?: string | null;
  waste_item_name?: string | null;
  waste_item_name_vi?: string | null;
  waste_item?: {
    id?: string | number;
    name?: string | null;
    name_vi?: string | null;
  };
  item?: {
    id?: string | number;
    name?: string | null;
    name_vi?: string | null;
  };
  scrap_material?: { name?: string | null; name_vi?: string | null };
  scrapMaterial?: { name?: string | null; name_vi?: string | null };
  seconds_ago?: number;
  caption?: string;
  title?: string;
  waste_type?: string;
  address?: string;
  current_location_name?: string;
  images?: string[] | string;
  image_url?: string;
  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  collection_status?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  quantity?: number | string;
  unit?: string;
  [key: string]: any;
};

type WasteCategory = {
  items?: {
    name?: string | null;
    name_vi?: string | null;
    display_name?: string | null;
  }[];
};

const FILTERS = [
  { label: "Tất cả", key: "all", icon: Recycle },
  { label: "Nhựa", key: "nhựa", icon: Package },
  { label: "Giấy", key: "giấy", icon: FileText },
  { label: "Kim loại", key: "kim loại", icon: Package },
  { label: "Thủy tinh", key: "thủy tinh", icon: Package },
  { label: "Hữu cơ", key: "hữu cơ", icon: Leaf },
  { label: "Khác", key: "khác", icon: Recycle },
];

const SORT_OPTIONS = ["Gần nhất", "Gần tôi", "Giá cao nhất"];

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("vi")
    .trim();

const CATEGORY_ALIASES: Record<string, string[]> = {
  nhua: ["nhua", "plastic", "pet", "polymer"],
  giay: ["giay", "paper", "carton", "cardboard"],
  "kim loai": [
    "kim loai",
    "metal",
    "aluminum",
    "aluminium",
    "steel",
    "iron",
    "dong",
    "nhom",
  ],
  "thuy tinh": ["thuy tinh", "glass"],
  "huu co": ["huu co", "organic", "food waste", "rac thuc pham"],
};

const isCompletedPost = (post: CollectionPost) => {
  const values = [post.collection_status, post.status, post.flow_status]
    .filter(Boolean)
    .map((value) => normalizeText(value));
  return (
    values.some((value) =>
      [
        "completed",
        "complete",
        "done",
        "da hoan tat",
        "hoan tat",
        "collected",
      ].includes(value),
    ) ||
    values.some(
      (value) => value.includes("completed") || value.includes("hoan tat"),
    )
  );
};

const matchesCategory = (wasteType: unknown, selectedCategory: string) => {
  if (selectedCategory === "all") return true;
  const type = normalizeText(wasteType);
  const selected = normalizeText(selectedCategory);
  const aliases = CATEGORY_ALIASES[selected] || [selected];

  if (selected === "khac") {
    const knownAliases = Object.values(CATEGORY_ALIASES).flat();
    return !knownAliases.some((alias) => type.includes(normalizeText(alias)));
  }
  return aliases.some((alias) => type.includes(normalizeText(alias)));
};

const getStatusLabel = (status: string) => {
  if (status === "WAITING_COLLECTOR") return "Chưa có người nhận";
  if (status === "COLLECTING") return "Đã có người nhận · Đang thu gom";
  if (status === "COMPLETED") return "Đã hoàn tất";
  if (status === "CANCELLED") return "Đã hủy";
  return "Đang cập nhật";
};

const getWasteTypeLabel = (value?: string) => {
  const key = normalizeText(value);
  const labels: Record<string, string> = {
    plastic: "Nhựa",
    nhua: "Nhựa",
    paper: "Giấy",
    giay: "Giấy",
    metal: "Kim loại",
    "kim loai": "Kim loại",
    glass: "Thủy tinh",
    "thuy tinh": "Thủy tinh",
    organic: "Hữu cơ",
    "huu co": "Hữu cơ",
    hazardous: "Rác thải nguy hại",
    "rac thai nguy hai": "Rác thải nguy hại",
    electronic: "Rác thải điện tử",
    "rac thai dien tu": "Rác thải điện tử",
    other: "Khác",
    khac: "Khác",
    general: "Khác",
    "food waste": "Rác thải thực phẩm",
    "rac thai thuc pham": "Rác thải thực phẩm",
    "plastic bottle": "Chai nhựa",
    "chai nhua": "Chai nhựa",
    "glass bottle": "Chai thủy tinh",
    "chai thuy tinh": "Chai thủy tinh",
    cardboard: "Bìa carton",
    carton: "Carton",
    battery: "Pin",
    "electronic waste": "Rác thải điện tử",
  };
  return labels[key] || value || "Chưa phân loại";
};

const getPostWasteItem = (
  post: CollectionPost,
  categories: WasteCategory[],
) => {
  const explicitName =
    post.waste_item?.name ||
    post.item?.name ||
    post.waste_item_name ||
    post.item_name ||
    post.scrap_material?.name ||
    post.scrapMaterial?.name;
  const titleItemName = String(post.title || "")
    .replace(/^cần thu gom\s*/i, "")
    .trim();
  const itemName = String(explicitName || titleItemName).trim();

  if (!itemName) return undefined;

  return categories
    .flatMap((category) => category.items || [])
    .find((item) => normalizeText(item.name) === normalizeText(itemName));
};

const getPostItemNameVi = (
  post: CollectionPost,
  categories: WasteCategory[],
) => {
  const value =
    post.waste_item?.name_vi ||
    post.item?.name_vi ||
    post.waste_item_name_vi ||
    post.item_name_vi;

  if (typeof value === "string" && value.trim()) return value.trim();

  const catalogName = getPostWasteItem(post, categories)?.name_vi;
  return typeof catalogName === "string" ? catalogName.trim() : "";
};

// Tên category chỉ dùng cho nhãn phân loại, không dùng làm tên item/tiêu đề.
const getPostCategoryLabel = (post: CollectionPost) => {
  return getWasteTypeLabel(post.waste_type);
};

const getPostDisplayTitle = (
  post: CollectionPost,
  categories: WasteCategory[],
) => {
  const originalTitle = String(post.title || "").trim();
  const itemNameVi = getPostItemNameVi(post, categories);
  if (!itemNameVi) return originalTitle || "Bài đăng thu gom";

  if (!originalTitle) return `Cần thu gom ${itemNameVi}`;
  const originalItemName = String(
    post.waste_item?.name ||
      post.item?.name ||
      post.waste_item_name ||
      post.item_name ||
      post.scrap_material?.name ||
      post.scrapMaterial?.name ||
      getPostWasteItem(post, categories)?.name ||
      "",
  ).trim();

  if (originalItemName) {
    const escaped = originalItemName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const replaced = originalTitle.replace(
      new RegExp(escaped, "i"),
      itemNameVi,
    );
    if (replaced !== originalTitle) return replaced;
  }
  if (/^cần thu gom\b/i.test(originalTitle)) {
    return originalTitle
      .toLocaleLowerCase("vi")
      .includes(itemNameVi.toLocaleLowerCase("vi"))
      ? originalTitle
      : `Cần thu gom ${itemNameVi}`;
  }

  return originalTitle;
};

const statusColor = (raw?: string) => {
  const status = normalizeCollectionFlowStatus(raw);
  switch (status) {
    case "WAITING_COLLECTOR":
      return { bg: "#FFF1D6", text: "#B96B00" };
    case "COLLECTING":
      return { bg: "#E0F0FF", text: "#1767B2" };
    case "COMPLETED":
      return { bg: "#D1FAE5", text: "#047857" };
    case "CANCELLED":
      return { bg: "#FEE2E2", text: "#B91C1C" };
    default:
      return { bg: "#EEF2F7", text: "#475569" };
  }
};

const normalizeImages = (images: any, imageUrl?: string): string[] => {
  let parsed: string[] = [];
  if (Array.isArray(images)) {
    parsed = images;
  } else if (typeof images === "string") {
    try {
      const value = JSON.parse(images);
      parsed = Array.isArray(value) ? value : [value];
    } catch {
      parsed = images.replace(/[{}]/g, "").split(",");
    }
  }

  parsed = parsed.filter(
    (img) =>
      typeof img === "string" && img.trim() !== "" && img.startsWith("http"),
  );

  if (parsed.length === 0 && imageUrl) parsed = [imageUrl];
  return parsed;
};

const formatTimeAgo = (seconds?: number) => {
  if (!seconds) return "Vừa xong";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days} ngày trước`;
  if (hours > 0) return `${hours} giờ trước`;
  if (minutes > 0) return `${minutes} phút trước`;
  return "Vừa xong";
};

const formatDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function CollectionPostsScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();
  const [posts, setPosts] = useState<CollectionPost[]>([]);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeSort, setActiveSort] = useState("Gần nhất");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scrapPrices, setScrapPrices] = useState<ScrapMaterialPrice[]>([]);
  const [wasteCategories, setWasteCategories] = useState<WasteCategory[]>([]);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCollectionPosts();
      setPosts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.log("Không thể tải bài đăng thu gom:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPosts();
      getWasteCategoriesAPI()
        .then((response) => {
          const data = response.data?.data;
          setWasteCategories(Array.isArray(data) ? data : []);
        })
        .catch((error) => console.error("LOAD WASTE CATEGORIES ERROR:", error));
      getScrapMaterialPrices()
        .then((data) => setScrapPrices(Array.isArray(data) ? data : []))
        .catch((error) =>
          console.error("LOAD COMMUNITY SCRAP PRICES ERROR:", error),
        );
    }, [fetchPosts]),
  );

  const isApprovedCollector =
    profile?.role === "collector" && profile?.collectorStatus === "approved";

  const filteredPosts = useMemo(() => {
    const keyword = normalizeText(searchText);
    let result = posts.filter((post) => {
      if (isCompletedPost(post)) return false;

      const searchableText = [
        post.title,
        post.caption,
        post.waste_type,
        getPostItemNameVi(post, wasteCategories),
        post.address,
        post.current_location_name,
        post.full_name,
      ]
        .filter(Boolean)
        .map(normalizeText)
        .join(" ");

      const matchesSearch = !keyword || searchableText.includes(keyword);
      return (
        matchesSearch &&
        matchesCategory(post.waste_type || post.title, activeCategory)
      );
    });

    if (activeSort === "Gần nhất") {
      result = [...result].sort(
        (a, b) => Number(a.seconds_ago || 0) - Number(b.seconds_ago || 0),
      );
    }
    return result;
  }, [posts, searchText, activeCategory, activeSort, wasteCategories]);

  const handleAccept = async (item: CollectionPost) => {
    try {
      await createCollectionOffer(item.id);
      Alert.alert("Thành công", "Đã gửi yêu cầu nhận đơn tới người dân.");
      fetchPosts();
    } catch (err: any) {
      Alert.alert(
        "Lỗi",
        err?.response?.data?.message || "Không gửi được yêu cầu nhận thu gom",
      );
    }
  };

  const openPostDetail = (item: CollectionPost) => {
    router.push({
      pathname: "/collection_post_detail",
      params: { id: String(item.id) },
    });
  };

  const handleLike = async (postId: string) => {
    if (likedPosts.includes(postId)) return;
    setLikedPosts((prev) => [...prev, postId]);
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, likes_count: (post.likes_count || 0) + 1 }
          : post,
      ),
    );
    try {
      await likeCollectionPost(postId);
    } catch (err) {
      setLikedPosts((prev) => prev.filter((id) => id !== postId));
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, likes_count: Math.max(0, (post.likes_count || 1) - 1) }
            : post,
        ),
      );
      console.log(err);
    }
  };

  const handleShare = async (item: CollectionPost) => {
    try {
      await shareCollectionPost(item.id);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === item.id
            ? { ...post, shares_count: (post.shares_count || 0) + 1 }
            : post,
        ),
      );
      Alert.alert("Chia sẻ", "Đã chia sẻ bài đăng");
    } catch (err) {
      console.log(err);
    }
  };

  const normalizePriceText = (value: unknown) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("vi")
      .trim();

  const priceCategoryAliases: Record<string, string[]> = {
    plastic: ["plastic", "nhua"],
    paper: ["paper", "giay", "carton", "cardboard"],
    metal: [
      "metal",
      "kim loai",
      "aluminum",
      "aluminium",
      "steel",
      "iron",
      "copper",
    ],
    glass: ["glass", "thuy tinh"],
    organic: ["organic", "huu co", "food waste"],
    hazardous: ["hazardous", "nguy hai", "electronic", "dien tu", "battery"],
    electronic: ["electronic", "dien tu"],
    other: ["other", "khac", "general", "mixed trash"],
  };
  const getPostPriceLabel = (post: CollectionPost) => {
    const type = normalizePriceText(post.waste_type);
    const aliases = priceCategoryAliases[type] || [type];
    const exactMaterial = scrapPrices.find((price) => {
      const name = normalizePriceText(price.name);
      return name === type;
    });
    const categoryItems = exactMaterial
      ? [exactMaterial]
      : scrapPrices.filter((price) =>
          aliases.some(
            (alias) => normalizePriceText(price.category_name) === alias,
          ),
        );
    if (!categoryItems.length) return null;
    const unit = categoryItems.find((price) => price.unit)?.unit || "kg";
    const matching = categoryItems.filter(
      (price) => (price.unit || "kg") === unit,
    );
    const mins = matching
      .map((price) => Number(price.min_price))
      .filter((v) => Number.isFinite(v) && v >= 0);
    const maxs = matching
      .map((price) => Number(price.max_price))
      .filter((v) => Number.isFinite(v) && v >= 0);
    if (!mins.length && !maxs.length) return null;

    const format = (value: number) =>
      `${(value * 1000).toLocaleString("vi-VN")} đ`;

    const min = mins.length ? Math.min(...mins) : null;
    const max = maxs.length ? Math.max(...maxs) : null;

    const range =
      min !== null && max !== null
        ? `${format(min)} – ${format(max)}`
        : min !== null
          ? `Từ ${format(min)}`
          : `Đến ${format(max as number)}`;

    return `${range}/${unit}`;
  };

  const renderPost = ({ item }: { item: CollectionPost }) => {
    const liked = likedPosts.includes(item.id);
    const rawStatus = isCompletedPost(item)
      ? "COMPLETED"
      : item.collection_status || item.status || item.flow_status;
    const status = normalizeCollectionFlowStatus(rawStatus);
    const statusColors = statusColor(status);
    const images = normalizeImages(item.images, item.image_url);
    const image = images[0];
    const location =
      item.current_location_name || item.address || "Chưa cập nhật địa chỉ";
    const priceLabel = getPostPriceLabel(item);
    const rawAvatarUrl =
      item.avatar_url ||
      item.profile_image_url ||
      item.profile_picture ||
      item.avatar ||
      item.user?.avatar_url ||
      item.user?.profile_image_url ||
      item.user?.avatar ||
      null;
    const avatarUrl = rawAvatarUrl
      ? resolveAvatarDisplayUrl(rawAvatarUrl)
      : undefined;

    return (
      <View style={styles.postCard}>
        <View style={styles.postHeader}>
          <UserAvatar
            uri={avatarUrl}
            fallbackName={item.full_name}
            size={48}
            style={styles.avatar}
          />
          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {item.full_name || "Người dùng"}
            </Text>
            <Text style={styles.postTime}>
              {formatTimeAgo(Number(item.seconds_ago))}
              {item.address ? ` · ${item.address}` : ""}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityLabel="Xem chi tiết bài đăng"
            style={styles.moreButton}
            onPress={() => openPostDetail(item)}
          >
            <Text style={styles.moreText}>•••</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => openPostDetail(item)}
          style={styles.postContent}
        >
          {image ? (
            <Image source={{ uri: image }} style={styles.postImage} />
          ) : (
            <View style={[styles.postImage, styles.imagePlaceholder]}>
              <Recycle size={34} color="#0B9B72" />
              <Text style={styles.placeholderText}>Bài đăng thu gom</Text>
            </View>
          )}
          <View style={styles.postDetails}>
            <Text style={styles.postTitle} numberOfLines={2}>
              {getPostDisplayTitle(item, wasteCategories)}
            </Text>

            <View
              style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}
            >
              {status === "WAITING_COLLECTOR" && (
                <AlertTriangle size={13} color={statusColors.text} />
              )}
              <Text style={[styles.statusText, { color: statusColors.text }]}>
                {getStatusLabel(status)}
              </Text>
            </View>

            {!!item.waste_type && (
              <View style={styles.wasteTypePill}>
                <Recycle size={14} color="#07845D" />
                <Text style={styles.wasteTypeText}>
                  {getPostCategoryLabel(item)}
                </Text>
              </View>
            )}

            {priceLabel ? (
              <View style={styles.postPriceRow}>
                <Coins size={22} color="#E58A16" />
                <View style={styles.priceContent}>
                  <Text style={styles.postPriceCaption}>Giá tham khảo</Text>
                  <Text style={styles.postPriceValue} numberOfLines={2}>
                    {priceLabel}
                  </Text>
                </View>
              </View>
            ) : null}

            {item.quantity !== undefined && item.quantity !== null && (
              <Text style={styles.quantityText}>
                {`Số lượng: ${item.quantity}${item.unit ? ` ${item.unit}` : ""}`}
              </Text>
            )}

            <View style={styles.locationRow}>
              <MapPin size={15} color="#16845C" />
              <Text style={styles.locationText} numberOfLines={2}>
                {location}
              </Text>
            </View>

            {!!item.start_date && (
              <View style={styles.dateRow}>
                <Clock3 size={14} color="#16845C" />
                <Text style={styles.dateText} numberOfLines={2}>
                  {formatDate(item.start_date)}
                  {item.end_date ? ` → ${formatDate(item.end_date)}` : ""}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        {!!item.caption && (
          <Text style={styles.caption} numberOfLines={2}>
            {item.caption}
          </Text>
        )}

        <View style={styles.socialRow}>
          <TouchableOpacity
            style={styles.socialAction}
            onPress={() => handleLike(item.id)}
          >
            <Heart
              size={18}
              color={liked ? "#F04452" : "#64748B"}
              fill={liked ? "#F04452" : "transparent"}
            />
            <Text style={[styles.socialCount, liked && styles.likedCount]}>
              {item.likes_count || 0}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.socialAction}
            onPress={() => openPostDetail(item)}
          >
            <MessageCircle size={18} color="#64748B" />
            <Text style={styles.socialCount}>{item.comments_count ?? 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.socialAction}
            onPress={() => handleShare(item)}
          >
            <Share2 size={17} color="#64748B" />
            <Text style={styles.socialCount}>{item.shares_count || 0}</Text>
          </TouchableOpacity>
          <View style={styles.socialSpacer} />
          {isApprovedCollector && status === "WAITING_COLLECTOR" && (
            <TouchableOpacity
              style={styles.smallAcceptButton}
              onPress={() => handleAccept(item)}
            >
              <Truck size={15} color="#FFFFFF" />
              <Text style={styles.smallAcceptText}>Nhận thu gom</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const ListHeader = (
    <View style={styles.feedHeader}>
      <View style={styles.headingRow}>
        <View style={styles.headingTextWrap}>
          <Text style={styles.heading}>Cộng đồng thu gom</Text>
          <Text style={styles.subtitle}>
            Tìm kiếm và kết nối các bài đăng thu gom
          </Text>
        </View>
        <TouchableOpacity
          style={styles.bookmarkButton}
          onPress={() =>
            Alert.alert(
              "Bài đã lưu",
              "Tính năng bài đã lưu chưa được kết nối với API.",
            )
          }
        >
          <Bookmark size={21} color="#0F766E" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Search size={18} color="#94A3B8" />
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Tìm kiếm loại rác, địa điểm, người đăng..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Tìm kiếm bài đăng"
        />
        {!!searchText && (
          <TouchableOpacity onPress={() => setSearchText("")}>
            <Text style={styles.clearSearch}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(item) => item.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
        renderItem={({ item: filter }) => {
          const Icon = filter.icon;
          const active = activeCategory === filter.key;
          return (
            <TouchableOpacity
              style={styles.categoryItem}
              onPress={() => setActiveCategory(filter.key)}
            >
              <View
                style={[
                  styles.categoryIcon,
                  active && styles.categoryIconActive,
                ]}
              >
                <Icon size={19} color={active ? "#FFFFFF" : "#0B9870"} />
              </View>
              <Text
                style={[
                  styles.categoryLabel,
                  active && styles.categoryLabelActive,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      <View style={styles.sortRow}>
        <View style={styles.sortOptions}>
          {SORT_OPTIONS.map((option) => {
            const active = activeSort === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.sortChip, active && styles.sortChipActive]}
                onPress={() => setActiveSort(option)}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    active && styles.sortChipTextActive,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity
          style={[
            styles.filterButton,
            showFilters && styles.filterButtonActive,
          ]}
          onPress={() => setShowFilters((value) => !value)}
        >
          <SlidersHorizontal
            size={15}
            color={showFilters ? "#FFFFFF" : "#334155"}
          />
          <Text
            style={[styles.filterText, showFilters && styles.filterTextActive]}
          >
            Bộ lọc
          </Text>
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filterPanel}>
          <Text style={styles.filterPanelTitle}>Lọc theo trạng thái</Text>
          <View style={styles.filterStatusRow}>
            {["Tất cả", "Đang thu gom", "Đã hoàn tất"].map((label) => (
              <View key={label} style={styles.filterStatusChip}>
                <Text style={styles.filterStatusText}>{label}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.filterHint}>
            Lọc khoảng cách và giá sẽ hoạt động khi API cung cấp tọa độ và giá
            thu gom.
          </Text>
        </View>
      )}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Bài đăng mới nhất</Text>
        <Text style={styles.resultCount}>{filteredPosts.length} bài đăng</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderPost}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Search size={28} color="#0B9870" />
            </View>
            <Text style={styles.emptyTitle}>
              {loading ? "Đang tải bài đăng..." : "Chưa tìm thấy bài đăng"}
            </Text>
            <Text style={styles.emptyText}>
              {searchText || activeCategory !== "all"
                ? "Thử thay đổi từ khóa hoặc chọn một loại rác khác."
                : "Hiện chưa có bài đăng thu gom để hiển thị."}
            </Text>
            {!loading && (
              <TouchableOpacity style={styles.retryButton} onPress={fetchPosts}>
                <Text style={styles.retryText}>Tải lại</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.9}
        onPress={() => router.push("/create_post")}
      >
        <Plus size={24} color="#FFFFFF" />
        <Text style={styles.fabText}>Tạo bài đăng</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F7FC",
  },
  listContent: {
    paddingBottom: 120,
  },
  feedHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headingTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  heading: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
    color: "#10233F",
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: "#64748B",
  },
  bookmarkButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2EAF1",
  },
  searchBox: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#E4ECF3",
    gap: 9,
    marginBottom: 15,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0px 2px 8px rgba(24, 60, 90, 0.04)" } as any)
      : {}),
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 13,
    color: "#0F172A",
    outlineStyle: "none" as any,
  },
  clearSearch: {
    fontSize: 24,
    color: "#94A3B8",
    paddingHorizontal: 3,
  },
  categoryList: {
    paddingBottom: 13,
    gap: 17,
  },
  categoryItem: {
    minWidth: 42,
    alignItems: "center",
    gap: 6,
  },
  categoryIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2EAF1",
    alignItems: "center",
    justifyContent: "center",
  },
  categoryIconActive: {
    backgroundColor: "#0BA879",
    borderColor: "#0BA879",
  },
  categoryLabel: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
  },
  categoryLabelActive: {
    color: "#07845D",
    fontWeight: "800",
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 17,
  },
  sortOptions: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
  },
  sortChip: {
    flex: 1,
    minHeight: 35,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EDF3",
    alignItems: "center",
    justifyContent: "center",
  },
  sortChipActive: {
    backgroundColor: "#DDF8EC",
    borderColor: "#B7EBD5",
  },
  sortChipText: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "700",
  },
  sortChipTextActive: {
    color: "#07845D",
  },
  filterButton: {
    minHeight: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EDF3",
  },
  filterButtonActive: {
    backgroundColor: "#0B9870",
    borderColor: "#0B9870",
  },
  filterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  filterPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E1EAEF",
  },
  filterPanelTitle: {
    color: "#172B45",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  filterStatusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  filterStatusChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  filterStatusText: {
    color: "#475569",
    fontSize: 11,
    fontWeight: "600",
  },
  filterHint: {
    color: "#94A3B8",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
  },
  sectionTitle: {
    color: "#142943",
    fontSize: 17,
    fontWeight: "800",
  },
  resultCount: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "600",
  },
  priceHint: {
    marginTop: 9,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "#EAF8F0",
    borderWidth: 1,
    borderColor: "#D4EFE0",
  },
  priceHintLabel: {
    fontSize: 11,
    color: "#64756B",
    fontWeight: "600",
  },
  priceHintValue: {
    marginTop: 2,
    fontSize: 13,
    color: "#078653",
    fontWeight: "800",
  },
  postCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    marginHorizontal: 12,
    marginBottom: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E4EEE8",
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0px 4px 14px rgba(24, 60, 90, 0.05)" } as any)
      : {
          shadowColor: "#183C5A",
          shadowOpacity: 0.04,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        }),
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    gap: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#DDF5E9",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    color: "#075B37",
    fontWeight: "800",
  },
  postTime: {
    fontSize: 12,
    lineHeight: 17,
    color: "#77858A",
    marginTop: 4,
  },
  moreButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 1,
  },
  postContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    minWidth: 0,
  },
  postImage: {
    width: 120,
    height: 196,
    flexShrink: 0,
    borderRadius: 17,
    marginTop: 12,
    backgroundColor: "#E6F4ED",
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  placeholderText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#07845D",
  },
  postDetails: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
    gap: 9,
  },
  postTitle: {
    color: "#454846",
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "800",
  },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  wasteTypePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#E0F8EC",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  wasteTypeText: {
    color: "#07845D",
    fontSize: 12,
    fontWeight: "800",
  },
  postPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 1,
    paddingVertical: 4,
  },
  priceContent: {
    flex: 1,
    minWidth: 0,
  },
  postPriceCaption: {
    color: "#8A6A3B",
    fontSize: 12,
    fontWeight: "600",
  },
  postPriceValue: {
    color: "#635310",
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "800",
  },
  quantityText: {
    fontSize: 13,
    color: "#17643F",
    fontWeight: "800",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 3,
  },
  locationText: {
    flex: 1,
    color: "#64748B",
    fontSize: 11,
    lineHeight: 17,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateText: {
    flex: 1,
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
  },
  caption: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F0F3F1",
    fontSize: 12,
    lineHeight: 18,
    color: "#64748B",
  },
  socialRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F0F3F6",
    marginTop: 12,
    paddingTop: 10,
    gap: 18,
  },
  socialAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 26,
  },
  socialCount: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  likedCount: {
    color: "#F04452",
  },
  socialSpacer: {
    flex: 1,
  },
  smallAcceptButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#0B9870",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  smallAcceptText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  emptyState: {
    marginHorizontal: 16,
    marginTop: 24,
    padding: 24,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5EDF3",
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "#E0F8EC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    color: "#142943",
    fontSize: 16,
    fontWeight: "800",
  },
  emptyText: {
    marginTop: 7,
    color: "#64748B",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 15,
    backgroundColor: "#0B9870",
    borderRadius: 11,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  fab: {
    position: "absolute",
    right: 17,
    bottom: 22,
    backgroundColor: "#0B9870",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    paddingVertical: 14,
    borderRadius: 999,
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },
});
