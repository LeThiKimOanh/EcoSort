import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  Platform,
  Modal,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import {
  Heart,
  MessageCircle,
  MapPin,
  Clock3,
  Package,
  Truck,
  Plus,
  Search,
  SlidersHorizontal,
  Recycle,
  ChevronRight,
  Trash2,
  Leaf,
  FileText,
  Coins,
  AlertTriangle,
  Image as ImageIcon,
  Send,
  X,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCollectionPosts,
  likeCollectionPost,
  commentCollectionPost,
  getCollectionPostComments,
  deleteCollectionPostComment,
  softDeleteMyCollectionPost,
} from "../../services/collection_post.service";
import UserAvatar from "@/components/UserAvatar";
import { getWasteCategoriesAPI } from "@/services/waste.service";
import { useProfileContext } from "@/contexts/profile-context";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
  scrapPriceMatchesWasteType,
} from "../../services/scrap_material.service";
import { normalizeCollectionFlowStatus } from "@/utils/collection-status";
import { showAppDialog } from "@/components/ui/AppDialog";

type CollectionPost = {
  id: string;
  user_id?: string;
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
  is_liked?: boolean;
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

const SORT_OPTIONS = ["Mới nhất", "Gần tôi", "Giá cao nhất"] as const;
const STATUS_FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "waiting", label: "Chờ nhận" },
  { key: "collecting", label: "Đang thu gom" },
  { key: "completed", label: "Đã hoàn tất" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number];
type StatusFilter = (typeof STATUS_FILTERS)[number]["key"];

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

const getStatusLabel = (
  status: string,
  options?: {
    hasPendingOffer?: boolean;
    isMyPendingOffer?: boolean;
    isMyCollection?: boolean;
    isCollector?: boolean;
  },
) => {
  if (status === "WAITING_COLLECTOR") {
    if (options?.isCollector && options.isMyPendingOffer) {
      return "Bạn đang gửi yêu cầu nhận đơn này";
    }
    if (options?.isCollector && options.hasPendingOffer) {
      return "Có người đang nhận đơn này";
    }
    return "Chưa có người nhận";
  }
  if (status === "COLLECTING") {
    if (options?.isCollector && options.isMyCollection) {
      return "Bạn đang tiến hành thu gom bài đăng này";
    }
    return "Đã có người nhận · Đang thu gom";
  }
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

const postFlowStatus = (post: CollectionPost) => {
  if (isCompletedPost(post)) return "COMPLETED";
  return normalizeCollectionFlowStatus(
    post.collection_status || post.status || post.flow_status,
  );
};

const postPoint = (post: CollectionPost) => {
  const latitude = Number(post.latitude);
  const longitude = Number(post.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) < 0.0001 && Math.abs(longitude) < 0.0001) return null;
  return { latitude, longitude };
};

const distanceKm = (
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
) => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const lat1 = toRad(fromLat);
  const lat2 = toRad(toLat);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
  const params = useLocalSearchParams<{
    postId?: string | string[];
    notice?: string | string[];
  }>();
  const focusPostId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;
  const focusIsNew =
    (Array.isArray(params.notice) ? params.notice[0] : params.notice) === "new";
  const [posts, setPosts] = useState<CollectionPost[]>([]);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeSort, setActiveSort] = useState<SortOption>("Mới nhất");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scrapPrices, setScrapPrices] = useState<ScrapMaterialPrice[]>([]);
  const [wasteCategories, setWasteCategories] = useState<WasteCategory[]>([]);
  const [commentModalPostId, setCommentModalPostId] = useState<string | null>(
    null,
  );
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCollectionPosts();
      const list = Array.isArray(res.data) ? res.data : [];
      setPosts(list);
      setLikedPosts(
        list
          .filter((post: CollectionPost) => post.is_liked)
          .map((post: CollectionPost) => post.id),
      );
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

  const ensureLocation = useCallback(async () => {
    if (userLocation) return userLocation;
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      showAppDialog(
        "Cần vị trí",
        "Hãy cho phép vị trí để xem bài đăng gần bạn.",
      );
      return null;
    }
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const next = {
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
    };
    setUserLocation(next);
    return next;
  }, [userLocation]);

  const referencePrice = useCallback(
    (post: CollectionPost) => {
      const values = scrapPrices
        .filter((price) => scrapPriceMatchesWasteType(price, post.waste_type))
        .flatMap((price) => [Number(price.max_price), Number(price.min_price)])
        .filter((value) => Number.isFinite(value) && value > 0);
      return values.length ? Math.max(...values) : null;
    },
    [scrapPrices],
  );

  const filteredPosts = useMemo(() => {
    let result = posts.filter((post) => {
      const flow = postFlowStatus(post);
      if (flow === "CANCELLED") return false;
      if (statusFilter === "waiting") return flow === "WAITING_COLLECTOR";
      if (statusFilter === "collecting") return flow === "COLLECTING";
      if (statusFilter === "completed") return flow === "COMPLETED";
      return flow !== "COMPLETED";
    });

    const keyword = isApprovedCollector ? normalizeText(searchText) : "";
    result = result.filter((post) => {
      const searchableText = keyword
        ? [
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
            .join(" ")
        : "";

      const matchesSearch = !keyword || searchableText.includes(keyword);
      return (
        matchesSearch &&
        matchesCategory(post.waste_type || post.title, activeCategory)
      );
    });

    const distanceOf = (post: CollectionPost) => {
      if (!userLocation) return Number.POSITIVE_INFINITY;
      const point = postPoint(post);
      if (!point) return Number.POSITIVE_INFINITY;
      return distanceKm(
        userLocation.latitude,
        userLocation.longitude,
        point.latitude,
        point.longitude,
      );
    };

    result = [...result].sort((a, b) => {
      if (activeSort === "Gần tôi") {
        const gap = distanceOf(a) - distanceOf(b);
        if (gap !== 0) return gap;
      }
      if (activeSort === "Giá cao nhất") {
        const left = referencePrice(a);
        const right = referencePrice(b);
        const gap = (right ?? -1) - (left ?? -1);
        if (gap !== 0) return gap;
      }
      return Number(a.seconds_ago || 0) - Number(b.seconds_ago || 0);
    });

    if (focusPostId) {
      result = [...result].sort((a, b) =>
        a.id === focusPostId ? -1 : b.id === focusPostId ? 1 : 0,
      );
    }

    return result;
  }, [
    posts,
    searchText,
    activeCategory,
    activeSort,
    statusFilter,
    userLocation,
    referencePrice,
    wasteCategories,
    isApprovedCollector,
    focusPostId,
  ]);

  const openPostDetail = (item: CollectionPost) => {
    router.push({
      pathname: "/collection_post_detail",
      params: { id: String(item.id) },
    });
  };

  const openCommentModal = useCallback(async (postId: string) => {
    setCommentModalPostId(postId);
    setCommentText("");
    setComments([]);
    setCommentsLoading(true);
    try {
      const res = await getCollectionPostComments(postId);
      const payload = res?.data ?? res;
      setComments(Array.isArray(payload) ? payload : payload?.data || []);
    } catch (err) {
      console.log(err);
      showAppDialog("Lỗi", "Không thể tải bình luận.");
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  const closeCommentModal = () => {
    setCommentModalPostId(null);
    setComments([]);
    setCommentText("");
  };

  const handleSendComment = async () => {
    if (!commentModalPostId || !commentText.trim()) return;
    try {
      const res = await commentCollectionPost(
        commentModalPostId,
        commentText.trim(),
      );
      const responseData = res?.data ?? res;
      const postedComment = responseData?.data ?? responseData;
      const newComment = {
        ...postedComment,
        full_name:
          postedComment?.full_name || profile?.fullName || "Người dùng",
        avatar_url: postedComment?.avatar_url || profile?.avatarUrl,
      };
      setComments((prev) => [newComment, ...prev]);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === commentModalPostId
            ? {
                ...post,
                comments_count: (post.comments_count ?? 0) + 1,
              }
            : post,
        ),
      );
      setCommentText("");
    } catch (err) {
      console.log(err);
      showAppDialog("Lỗi", "Không gửi được bình luận.");
    }
  };

  const goToCreatePost = () => router.push("/create_post");

  const pickImageForPost = async () => {
    if (Platform.OS === "web") {
      goToCreatePost();
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showAppDialog(
          "Quyền truy cập",
          "Vui lòng cho phép truy cập thư viện ảnh.",
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      router.push({
        pathname: "/create_post",
        params: { imageUri: result.assets[0].uri },
      });
    } catch (err) {
      console.log(err);
      goToCreatePost();
    }
  };

  const residentAvatarUrl = profile?.avatarUrl
    ? resolveAvatarDisplayUrl(profile.avatarUrl)
    : undefined;

  const handleLike = async (postId: string) => {
    const wasLiked = likedPosts.includes(postId);
    setLikedPosts((prev) =>
      wasLiked ? prev.filter((id) => id !== postId) : [...prev, postId],
    );
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              likes_count: Math.max(
                0,
                (post.likes_count || 0) + (wasLiked ? -1 : 1),
              ),
            }
          : post,
      ),
    );
    try {
      const res = await likeCollectionPost(postId);
      const liked = Boolean(res?.liked);
      setLikedPosts((prev) =>
        liked
          ? prev.includes(postId)
            ? prev
            : [...prev, postId]
          : prev.filter((id) => id !== postId),
      );
    } catch (err) {
      setLikedPosts((prev) =>
        wasLiked
          ? prev.includes(postId)
            ? prev
            : [...prev, postId]
          : prev.filter((id) => id !== postId),
      );
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                likes_count: Math.max(
                  0,
                  (post.likes_count || 0) + (wasLiked ? 1 : -1),
                ),
              }
            : post,
        ),
      );
      console.log(err);
    }
  };

  const openOwnPostMenu = (item: CollectionPost) => {
    const flow = normalizeCollectionFlowStatus(
      item.collection_status || item.status,
    );
    const cannotDelete =
      flow === "COLLECTING" || Boolean(item.has_pending_offer);
    showAppDialog(item.title || "Bài đăng của bạn", undefined, [
      {
        text: "Chỉnh sửa bài đăng",
        onPress: () =>
          router.push({
            pathname: "/create_post",
            params: { postId: String(item.id) },
          }),
      },
      {
        text: "Xóa bài đăng",
        style: "destructive",
        onPress: () => {
          if (cannotDelete) {
            showAppDialog(
              "Chưa xóa được",
              "Bài này đã có người xin nhận hoặc đang được thu gom, nên chưa xóa được.",
              [{ text: "Đã hiểu" }],
            );
            return;
          }
          showAppDialog(
            "Xóa bài đăng?",
            "Bài sẽ rời bảng tin và được lưu trong lịch sử với nhãn Bài đăng đã bị xóa.",
            [
              { text: "Không", style: "cancel" },
              {
                text: "Xóa",
                style: "destructive",
                onPress: () => {
                  void (async () => {
                    try {
                      await softDeleteMyCollectionPost(item.id);
                      setPosts((prev) =>
                        prev.filter((post) => post.id !== item.id),
                      );
                      showAppDialog(
                        "Đã xóa khỏi bảng tin",
                        "Bạn có thể xem lại trong Lịch sử bài đăng.",
                      );
                    } catch (err: any) {
                      showAppDialog(
                        "Không xóa được",
                        err?.response?.data?.message || "Thử lại sau.",
                      );
                    }
                  })();
                },
              },
            ],
          );
        },
      },
      { text: "Đóng", style: "cancel" },
    ]);
  };

  const getPostPriceLabel = (post: CollectionPost) => {
    const categoryItems = scrapPrices.filter((price) =>
      scrapPriceMatchesWasteType(price, post.waste_type),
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
      `${Math.round(value).toLocaleString("vi-VN")} VND`;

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

    const hasPendingOffer = Boolean(item.has_pending_offer);
    const socialRow = (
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
          onPress={() => openCommentModal(item.id)}
        >
          <MessageCircle size={18} color="#64748B" />
          <Text style={styles.socialCount}>{item.comments_count ?? 0}</Text>
        </TouchableOpacity>
        <View style={styles.socialSpacer} />
        <TouchableOpacity
          style={styles.detailLink}
          onPress={() => openPostDetail(item)}
          accessibilityLabel="Xem chi tiết bài đăng"
        >
          <Text style={styles.detailLinkText}>Xem chi tiết</Text>
          <ChevronRight size={14} color="#087653" />
        </TouchableOpacity>
        {isApprovedCollector &&
          status === "WAITING_COLLECTOR" &&
          !hasPendingOffer && (
            <TouchableOpacity
              style={styles.smallAcceptButton}
              onPress={() => openPostDetail(item)}
            >
              <Truck size={15} color="#FFFFFF" />
              <Text style={styles.smallAcceptText}>Nhận thu gom</Text>
            </TouchableOpacity>
          )}
      </View>
    );

    const postHeader = (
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
        {String(item.user_id || "") === String(profile.userId || "") ? (
          <TouchableOpacity
            accessibilityLabel="Tùy chọn bài đăng"
            style={styles.moreButton}
            onPress={() => openOwnPostMenu(item)}
          >
            <Text style={styles.moreText}>•••</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.moreButton} />
        )}
      </View>
    );

    const highlighted = !!focusPostId && focusPostId === item.id;

    const postInfo = (
      <>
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
              {getStatusLabel(status, {
                hasPendingOffer,
                isMyPendingOffer: item.viewer_offer_status === "pending",
                isMyCollection:
                  item.viewer_offer_status === "accepted" ||
                  String(item.collector_id || "") === String(profile.userId || ""),
                isCollector: isApprovedCollector,
              })}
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
      </>
    );

    return (
      <View
        style={[
          styles.postCard,
          highlighted &&
            (focusIsNew ? styles.postCardHighlight : styles.postCardHighlightSoft),
        ]}
      >
        {highlighted && focusIsNew ? (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>Mới</Text>
          </View>
        ) : null}
        {postHeader}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => openPostDetail(item)}
          style={styles.postContent}
        >
          {postInfo}
        </TouchableOpacity>

        {!!item.caption && (
          <Text style={styles.caption} numberOfLines={2}>
            {item.caption}
          </Text>
        )}

        {socialRow}
      </View>
    );
  };

  const filtersApplied = statusFilter !== "all";
  const chooseSort = async (option: SortOption) => {
    if (option === "Gần tôi") {
      const location = await ensureLocation();
      if (!location) return;
    }
    setActiveSort(option);
  };

  const feedControls = (
    <>
      <View style={styles.sortRow}>
        <View style={styles.sortOptions}>
          {SORT_OPTIONS.map((option) => {
            const active = activeSort === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.sortChip, active && styles.sortChipActive]}
                onPress={() => void chooseSort(option)}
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
            (showFilters || filtersApplied) && styles.filterButtonActive,
          ]}
          onPress={() => setShowFilters((value) => !value)}
        >
          <SlidersHorizontal
            size={15}
            color={showFilters || filtersApplied ? "#FFFFFF" : "#334155"}
          />
          <Text
            style={[
              styles.filterText,
              (showFilters || filtersApplied) && styles.filterTextActive,
            ]}
          >
            Bộ lọc
          </Text>
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filterPanel}>
          <Text style={styles.filterPanelTitle}>Trạng thái đơn</Text>
          <View style={styles.filterStatusRow}>
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.filterStatusChip,
                    active && styles.filterStatusChipActive,
                  ]}
                  onPress={() => setStatusFilter(item.key)}
                >
                  <Text
                    style={[
                      styles.filterStatusText,
                      active && styles.filterStatusTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </>
  );

  const residentListHeader = (
    <View style={styles.feedHeader}>
      <View style={styles.residentHero}>
        <View style={styles.headingTextWrap}>
          <Text style={styles.residentHeroTitle}>Bảng tin xanh</Text>
          <Text style={styles.residentHeroSubtitle}>Cộng đồng EcoSort</Text>
        </View>
        <Image
          source={require("@/assets/images/logo-ecosort.jpg")}
          style={styles.headingLogo}
        />
      </View>

      <View style={styles.composerCard}>
        <View style={styles.composerTopRow}>
          <UserAvatar
            uri={residentAvatarUrl}
            fallbackName={profile?.fullName}
            size={44}
            style={styles.composerAvatar}
          />
          <TouchableOpacity
            style={styles.composerPrompt}
            activeOpacity={0.85}
            onPress={goToCreatePost}
          >
            <Text style={styles.composerPromptText}>
              Bạn muốn đăng gì về thu gom hôm nay?
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.composerActions}>
          <TouchableOpacity
            style={styles.composerActionBtn}
            onPress={pickImageForPost}
          >
            <ImageIcon size={18} color="#087653" />
            <Text style={styles.composerActionText}>Ảnh</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.composerActionBtn}
            onPress={goToCreatePost}
          >
            <FileText size={18} color="#087653" />
            <Text style={styles.composerActionText}>Đăng bài</Text>
          </TouchableOpacity>
        </View>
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

      {feedControls}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Bài đăng gần đây</Text>
        <Text style={styles.resultCount}>{filteredPosts.length} bài đăng</Text>
      </View>
    </View>
  );

  const collectorListHeader = (
    <View style={styles.feedHeader}>
      <View style={styles.headingRow}>
        <View style={styles.headingTextWrap}>
          <Text style={styles.heading}>Cộng đồng thu gom</Text>
          <Text style={styles.subtitle}>
            Tìm kiếm và kết nối các bài đăng thu gom
          </Text>
        </View>
        <Image
          source={require("@/assets/images/logo-ecosort.jpg")}
          style={styles.headingLogo}
        />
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

      {feedControls}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Bài đăng mới nhất</Text>
        <Text style={styles.resultCount}>{filteredPosts.length} bài đăng</Text>
      </View>
    </View>
  );

  const ListHeader = isApprovedCollector
    ? collectorListHeader
    : residentListHeader;

  return (
    <SafeAreaView
      style={[
        styles.container,
        !isApprovedCollector && styles.containerResident,
      ]}
      edges={["top", "left", "right"]}
    >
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

      {isApprovedCollector ? (
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.9}
          onPress={goToCreatePost}
        >
          <Plus size={24} color="#FFFFFF" />
          <Text style={styles.fabText}>Tạo bài đăng</Text>
        </TouchableOpacity>
      ) : null}

      <Modal
        visible={commentModalPostId !== null}
        animationType="slide"
        transparent
        onRequestClose={closeCommentModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.commentModalCard}>
            <View style={styles.commentModalHeader}>
              <Text style={styles.commentModalTitle}>Bình luận</Text>
              <TouchableOpacity
                onPress={closeCommentModal}
                accessibilityLabel="Đóng bình luận"
              >
                <X size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {commentsLoading ? (
              <View style={styles.commentLoading}>
                <ActivityIndicator color="#0BA879" />
              </View>
            ) : (
              <ScrollView
                style={styles.commentList}
                keyboardShouldPersistTaps="handled"
              >
                {comments.length === 0 ? (
                  <Text style={styles.commentEmpty}>
                    Chưa có bình luận. Hãy là người đầu tiên!
                  </Text>
                ) : (
                  comments.map((commentItem: any) => {
                    const rawCommentAvatar =
                      commentItem.avatar_url ||
                      commentItem.avatarUrl ||
                      commentItem.profile_image_url;
                    const commentAvatarUrl = rawCommentAvatar
                      ? resolveAvatarDisplayUrl(rawCommentAvatar)
                      : undefined;
                    const commentUserName =
                      commentItem.full_name ||
                      commentItem.fullName ||
                      "Người dùng";
                    return (
                      <View
                        key={String(
                          commentItem.id ??
                            commentUserName + commentItem.content,
                        )}
                        style={styles.commentItem}
                      >
                        <UserAvatar
                          uri={commentAvatarUrl}
                          fallbackName={commentUserName}
                          size={40}
                          style={styles.commentAvatar}
                        />
                        <View style={styles.commentBubble}>
                          <Text style={styles.commentUser}>
                            {commentUserName}
                          </Text>
                          <Text style={styles.commentContent}>
                            {commentItem.content}
                          </Text>
                        </View>
                        {String(commentItem.user_id || "") ===
                        String(profile.userId || "") ? (
                          <TouchableOpacity
                            accessibilityLabel="Xóa bình luận"
                            onPress={() => {
                              showAppDialog("Xóa bình luận?", undefined, [
                                { text: "Không", style: "cancel" },
                                {
                                  text: "Xóa",
                                  style: "destructive",
                                  onPress: () => {
                                    void (async () => {
                                      try {
                                        await deleteCollectionPostComment(
                                          commentModalPostId as string,
                                          String(commentItem.id),
                                        );
                                        setComments((prev) =>
                                          prev.filter(
                                            (row) => row.id !== commentItem.id,
                                          ),
                                        );
                                        setPosts((prev) =>
                                          prev.map((post) =>
                                            post.id === commentModalPostId
                                              ? {
                                                  ...post,
                                                  comments_count: Math.max(
                                                    0,
                                                    (post.comments_count ?? 1) -
                                                      1,
                                                  ),
                                                }
                                              : post,
                                          ),
                                        );
                                      } catch (err: any) {
                                        showAppDialog(
                                          "Không xóa được",
                                          err?.response?.data?.message ||
                                            "Thử lại sau.",
                                        );
                                      }
                                    })();
                                  },
                                },
                              ]);
                            }}
                          >
                            <Trash2 size={16} color="#B91C1C" />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}

            <View style={styles.commentInputRow}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Viết bình luận..."
                placeholderTextColor="#94A3B8"
                style={styles.commentInput}
                multiline
              />
              <TouchableOpacity
                style={styles.sendCommentButton}
                onPress={handleSendComment}
                disabled={!commentText.trim()}
              >
                <Send size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F7FC",
  },
  containerResident: {
    backgroundColor: "#F5F9F6",
  },
  residentHero: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  residentHeroTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: "#087653",
    letterSpacing: -0.4,
  },
  residentHeroSubtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: "#64748B",
    fontWeight: "600",
  },
  composerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#DCEFE4",
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0px 4px 14px rgba(8, 118, 83, 0.06)" } as any)
      : {
          shadowColor: "#087653",
          shadowOpacity: 0.06,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        }),
  },
  composerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  composerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#DDF5E9",
    overflow: "hidden",
  },
  composerPrompt: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: "#F0F7F3",
    borderWidth: 1,
    borderColor: "#E2EFE8",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  composerPromptText: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  composerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EEF4F0",
  },
  composerActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 40,
    borderRadius: 14,
    backgroundColor: "#E8F8F0",
  },
  composerActionText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#087653",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  commentModalCard: {
    maxHeight: "78%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 24 : 16,
  },
  commentModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  commentModalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#142943",
  },
  commentLoading: {
    paddingVertical: 28,
    alignItems: "center",
  },
  commentList: {
    maxHeight: 360,
    marginBottom: 10,
  },
  commentEmpty: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 13,
    paddingVertical: 24,
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#DDF5E9",
    overflow: "hidden",
  },
  commentBubble: {
    flex: 1,
    backgroundColor: "#F5F9F6",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  commentUser: {
    fontSize: 12,
    fontWeight: "800",
    color: "#087653",
    marginBottom: 3,
  },
  commentContent: {
    fontSize: 13,
    lineHeight: 19,
    color: "#334155",
  },
  commentInputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
    paddingTop: 10,
  },
  commentInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 96,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2EAF1",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
    backgroundColor: "#FAFCFB",
    outlineStyle: "none" as any,
  },
  sendCommentButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#0BA879",
    alignItems: "center",
    justifyContent: "center",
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
  headingLogo: {
    width: 46,
    height: 46,
    borderRadius: 12,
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
  filterStatusChipActive: {
    backgroundColor: "#087653",
  },
  filterStatusTextActive: {
    color: "#FFFFFF",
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
  postCardHighlight: {
    borderWidth: 2,
    borderColor: "#087653",
    backgroundColor: "#E8F6EF",
  },
  postCardHighlightSoft: {
    borderWidth: 1.5,
    borderColor: "#C5DDD0",
    backgroundColor: "#F8FBF9",
  },
  newBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 2,
    backgroundColor: "#087653",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  newBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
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
  detailLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  detailLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#087653",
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
