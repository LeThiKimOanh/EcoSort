import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
  ActivityIndicator,
  Linking,
} from "react-native";
import * as Location from "expo-location";

import {
  Heart,
  MessageCircle,
  MapPin,
  Package,
  Truck,
  Send,
  ChevronLeft,
  CalendarDays,
  BadgeCheck,
  Phone,
  Trash2,
} from "lucide-react-native";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";
import UserAvatar from "@/components/UserAvatar";
import CollectionPostLocationMap from "@/components/post/CollectionPostLocationMap";
import { useProfileContext } from "@/contexts/profile-context";
import { showAppDialog } from "@/components/ui/AppDialog";
import { openCollectorRegister } from "@/utils/collector-register-gate";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

import COLORS from "../constants/colors";

import {
  likeCollectionPost,
  commentCollectionPost,
  getCollectionPostById,
  getCollectionPostComments,
  createCollectionOffer,
  cancelMyCollectionOffer,
  deleteCollectionPostComment,
  restoreMyCollectionPost,
} from "../services/collection_post.service";
import { getWasteCategoriesAPI } from "@/services/waste.service";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
  normalizePriceText,
  scrapPriceMatchesWasteType,
} from "../services/scrap_material.service";

type WasteCategory = {
  items?: {
    name?: string | null;
    name_vi?: string | null;
    display_name?: string | null;
  }[];
};

type LocationCoordinate = {
  latitude: number;
  longitude: number;
};

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("vi")
    .trim();

const getLocalizedPostTitle = (
  post: any,
  categories: WasteCategory[],
  fallbackTitle: string,
) => {
  const title = String(post?.title || "").trim();
  const providedName =
    post?.waste_item?.name_vi ||
    post?.item?.name_vi ||
    post?.waste_item_name_vi ||
    post?.item_name_vi;
  const itemNameFromTitle = title.replace(/^cần thu gom\s*/i, "").trim();
  const item = categories
    .flatMap((category) => category.items || [])
    .find(
      (wasteItem) =>
        normalizeText(wasteItem.name) === normalizeText(itemNameFromTitle),
    );
  const itemNameVi =
    (typeof providedName === "string" && providedName.trim()) ||
    item?.name_vi?.trim() ||
    "";

  if (!title) {
    return itemNameVi
      ? `Cần thu gom ${itemNameVi}`
      : fallbackTitle || "Bài đăng thu gom";
  }

  if (!itemNameVi) return title;

  if (/^cần thu gom\b/i.test(title)) {
    return `Cần thu gom ${itemNameVi}`;
  }

  const originalItemName =
    post?.waste_item?.name ||
    post?.item?.name ||
    post?.waste_item_name ||
    post?.item_name ||
    item?.name;
  if (!originalItemName) return title;

  const escaped = String(originalItemName).replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );
  return title.replace(new RegExp(escaped, "i"), itemNameVi);
};

export default function CollectionPostDetailScreen() {
  const router = useRouter();
  const { profile, remoteLoaded } = useProfileContext();
  const { width } = useWindowDimensions();

  const { id, fromHistory, notice } = useLocalSearchParams<{
    id?: string | string[];
    fromHistory?: string | string[];
    notice?: string | string[];
  }>();
  const postId = Array.isArray(id) ? id[0] : id;
  const openedFromHistory =
    (Array.isArray(fromHistory) ? fromHistory[0] : fromHistory) === "1";
  const openedFromNewNotice =
    (Array.isArray(notice) ? notice[0] : notice) === "new";
  const [postState, setPostState] = useState<{
    requestedId: string;
    post: any | null;
    error: boolean;
  }>({ requestedId: "", post: null, error: false });
  const isPostStateCurrent = postState.requestedId === (postId ?? "");
  const post = isPostStateCurrent ? postState.post : null;
  const postLoading = Boolean(postId) && !isPostStateCurrent;
  const postLoadError = isPostStateCurrent && postState.error;

  const [comment, setComment] = useState("");

  const [sendingOffer, setSendingOffer] = useState(false);
  const [cancellingOffer, setCancellingOffer] = useState(false);

  const [comments, setComments] = useState<any[]>([]);

  const [liked, setLiked] = useState(false);

  const [likesCount, setLikesCount] = useState(0);

  const [commentsCount, setCommentsCount] = useState(0);

  const [priceMaterial, setPriceMaterial] = useState<ScrapMaterialPrice | null>(
    null,
  );
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceLoadError, setPriceLoadError] = useState(false);
  const [wasteCategories, setWasteCategories] = useState<WasteCategory[]>([]);
  const [geocodedLocation, setGeocodedLocation] = useState<{
    address: string;
    coordinate: LocationCoordinate | null;
    error: string;
  } | null>(null);
  const postAddress = String(post?.address || "").trim();
  const postLatitude = Number(post?.latitude);
  const postLongitude = Number(post?.longitude);
  const hasPostCoordinates =
    post?.latitude != null &&
    post?.longitude != null &&
    Number.isFinite(postLatitude) &&
    Number.isFinite(postLongitude) &&
    postLatitude >= -90 &&
    postLatitude <= 90 &&
    postLongitude >= -180 &&
    postLongitude <= 180;
  const locationCoordinate = hasPostCoordinates
    ? { latitude: postLatitude, longitude: postLongitude }
    : geocodedLocation?.address === postAddress
      ? geocodedLocation.coordinate
      : null;
  const locationMapError =
    geocodedLocation?.address === postAddress ? geocodedLocation.error : "";
  const locationMapLoading = Boolean(
    postAddress &&
    !hasPostCoordinates &&
    geocodedLocation?.address !== postAddress,
  );

  useEffect(() => {
    let isActive = true;

    getWasteCategoriesAPI()
      .then((response) => {
        const data = response.data?.data;
        if (isActive) {
          setWasteCategories(Array.isArray(data) ? data : []);
        }
      })
      .catch((error) => {
        console.error("LOAD WASTE CATEGORIES ERROR:", error);
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    if (!postId) return;

    getCollectionPostById(String(postId))
      .then((data) => {
        if (!isActive) return;
        setPostState({
          requestedId: postId,
          post: data,
          error: false,
        });
        setLiked(Boolean(data.is_liked));
        setLikesCount(Number(data.likes_count) || 0);
        setCommentsCount(Number(data.comments_count) || 0);
        setComments([]);
        setPriceMaterial(null);
        setPriceLoading(true);
        setPriceLoadError(false);
      })
      .catch((error) => {
        console.error("LOAD POST DETAIL ERROR:", error);
        if (isActive) {
          setPostState({
            requestedId: postId,
            post: null,
            error: true,
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, [postId]);

  useEffect(() => {
    let isActive = true;
    const address = String(post?.address || "").trim();
    if (
      !address ||
      hasPostCoordinates ||
      geocodedLocation?.address === address
    ) {
      return;
    }

    Location.geocodeAsync(address)
      .then((results) => {
        if (!isActive) return;

        const firstResult = results?.[0];
        if (!firstResult) {
          setGeocodedLocation({
            address,
            coordinate: null,
            error: "Không tìm thấy vị trí từ địa chỉ này.",
          });
          return;
        }

        setGeocodedLocation({
          address,
          coordinate: {
            latitude: firstResult.latitude,
            longitude: firstResult.longitude,
          },
          error: "",
        });
      })
      .catch((error) => {
        console.error("GEOCODE COLLECTION POST ADDRESS ERROR:", error);
        if (isActive) {
          setGeocodedLocation({
            address,
            coordinate: null,
            error: "Không thể tìm vị trí từ địa chỉ này.",
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, [
    geocodedLocation?.address,
    hasPostCoordinates,
    post?.address,
    post?.latitude,
    post?.longitude,
  ]);

  useEffect(() => {
    if (!post?.id) return;

    let isActive = true;
    getCollectionPostComments(post.id)
      .then((res) => {
        if (isActive) setComments(res.data || []);
      })
      .catch((err) => console.log(err));

    return () => {
      isActive = false;
    };
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;

    let isActive = true;
    getScrapMaterialPrices()
      .then((prices) => {
        if (!isActive) return;

        const wasteType = normalizePriceText(post.waste_type);
        const title = normalizePriceText(post.title);
        const exactMatch = prices.find((item) => {
          const materialName = normalizePriceText(item.name);
          return materialName === wasteType || materialName === title;
        });
        const relatedMatch = prices.find((item) => {
          const materialName = normalizePriceText(item.name);
          return materialName.length > 1 && title.includes(materialName);
        });
        const categoryPrices = prices.filter((item) =>
          scrapPriceMatchesWasteType(item, post.waste_type),
        );

        if (exactMatch || relatedMatch) {
          setPriceMaterial(exactMatch || relatedMatch || null);
        } else if (categoryPrices.length > 0) {
          const unitPrices = categoryPrices.filter(
            (item) => item.unit === categoryPrices[0].unit,
          );
          const minPrices = unitPrices
            .filter((item) => item.min_price != null && item.min_price !== "")
            .map((item) => Number(item.min_price))
            .filter(Number.isFinite);
          const maxPrices = unitPrices
            .filter((item) => item.max_price != null && item.max_price !== "")
            .map((item) => Number(item.max_price))
            .filter(Number.isFinite);
          setPriceMaterial({
            ...categoryPrices[0],
            name: categoryPrices[0].category_name || categoryPrices[0].name,
            min_price: minPrices.length ? Math.min(...minPrices) : null,
            max_price: maxPrices.length ? Math.max(...maxPrices) : null,
          });
        } else {
          setPriceMaterial(null);
        }
        setPriceLoading(false);
      })
      .catch((error) => {
        console.error("LOAD POST MATERIAL PRICE ERROR:", error);
        if (isActive) {
          setPriceLoadError(true);
          setPriceLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [post]);

  const handleLike = async () => {
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikesCount((prev: number) => Math.max(0, prev + (wasLiked ? -1 : 1)));
    try {
      const res = await likeCollectionPost(post.id);
      const nowLiked = Boolean(res?.liked);
      setLiked(nowLiked);
      if (nowLiked === wasLiked) {
        setLikesCount((prev: number) =>
          Math.max(0, prev + (wasLiked ? 1 : -1)),
        );
      }
    } catch (err) {
      setLiked(wasLiked);
      setLikesCount((prev: number) => Math.max(0, prev + (wasLiked ? 1 : -1)));
      console.log(err);
    }
  };

  const handleDeleteComment = (commentId: string) => {
    showAppDialog("Xóa bình luận?", undefined, [
      { text: "Không", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              await deleteCollectionPostComment(String(post.id), commentId);
              setComments((prev: any[]) =>
                prev.filter((row) => String(row.id) !== commentId),
              );
              setCommentsCount((prev: number) => Math.max(0, prev - 1));
            } catch (err: any) {
              showAppDialog(
                "Không xóa được",
                err?.response?.data?.message || "Thử lại sau.",
              );
            }
          })();
        },
      },
    ]);
  };

  const handleRestorePost = () => {
    void (async () => {
      try {
        await restoreMyCollectionPost(String(post.id));
        showAppDialog("Đã đăng lại", "Bài đã trở lại bảng tin.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } catch (err: any) {
        showAppDialog(
          "Không đăng lại được",
          err?.response?.data?.message || "Thử lại sau.",
        );
      }
    })();
  };

  const handleSendComment = async () => {
    try {
      if (!comment.trim()) return;

      const res = await commentCollectionPost(post.id, comment);
      const responseData = res?.data;
      const postedComment = responseData?.data ?? responseData;

      const newComment = {
        ...postedComment,
        full_name: postedComment?.full_name || profile?.fullName || "Người dùng",
        avatar_url: postedComment?.avatar_url || profile?.avatarUrl,
      };

      setComments([newComment, ...comments]);

      setCommentsCount((prev: number) => prev + 1);

      setComment("");
    } catch (err) {
      console.log(err);
    }
  };

  const isCollector = profile?.role === "collector";
  const isApprovedCollector =
    isCollector &&
    String(profile?.collectorStatus || "").toLowerCase() === "approved";

  const maskPhone = (phone: string) => phone.replace(/\d/g, "*");

  const alertResidentOnly = () => {
    showAppDialog(
      "Bạn phải đăng kí trở thành người thu gom mới có quyền thực hiện hành động này.",
    );
  };

  const openPhone = () => {
    if (!isCollector) {
      alertResidentOnly();
      return;
    }
    if (!isApprovedCollector) {
      showAppDialog(
        "Hồ sơ đang chờ duyệt",
        "Bạn cần được quản trị viên phê duyệt hồ sơ người thu gom trước khi liên hệ người đăng.",
      );
      return;
    }
    const phone = String(post?.contact_phone || "").trim();
    if (!phone) {
      showAppDialog("Không có số điện thoại", "Người đăng chưa cung cấp SĐT liên hệ.");
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleAccept = () => {
    if (!isCollector) {
      showAppDialog(
        "Bạn phải đăng kí trở thành người thu gom mới có quyền thực hiện hành động này.",
        undefined,
        [
          {
            text: "OK",
            onPress: () => openCollectorRegister(router, profile, remoteLoaded),
          },
        ],
      );
      return;
    }

    if (
      post?.status === "COMPLETED" ||
      post?.collection_status === "COMPLETED"
    ) {
      showAppDialog(
        "Bài đăng đã hoàn tất",
        "Bài đăng này không còn nhận yêu cầu thu gom.",
      );
      return;
    }

    if (!isApprovedCollector) {
      showAppDialog(
        "Hồ sơ đang chờ duyệt",
        "Bạn cần được quản trị viên phê duyệt hồ sơ người thu gom trước khi gửi yêu cầu nhận thu gom.",
        [
          { text: "Để sau", style: "cancel" },
          {
            text: "Xem đăng ký",
            onPress: () => openCollectorRegister(router, profile, remoteLoaded),
          },
        ],
      );
      return;
    }

    if (!post?.id || sendingOffer) return;
    if (post?.viewer_offer_status === "pending") return;
    if (post?.has_pending_offer) {
      showAppDialog(
        "Có người đang nhận đơn này",
        "Bài đăng đang chờ người dân phản hồi một yêu cầu thu gom khác.",
      );
      return;
    }

    void (async () => {
      try {
        setSendingOffer(true);
        await createCollectionOffer(String(post.id));
        showAppDialog(
          "Đã gửi yêu cầu",
          "Yêu cầu thu gom đã được gửi tới người đăng bài. Họ sẽ xem và xác nhận.",
          [
            {
              text: "OK",
              onPress: () =>
                router.replace({
                  pathname: "/my_pickup_posts",
                  params: { tab: "PENDING" },
                }),
            },
          ],
        );
      } catch (err: any) {
        showAppDialog(
          "Không gửi được yêu cầu",
          err?.response?.data?.message || "Không gửi được yêu cầu nhận thu gom.",
        );
      } finally {
        setSendingOffer(false);
      }
    })();
  };

  const cancelPendingOffer = () => {
    const offerId = post?.viewer_offer_id;
    if (!offerId || cancellingOffer) return;
    showAppDialog(
      "Hủy yêu cầu thu gom",
      "Bài đăng sẽ trở lại trạng thái chờ người nhận, để người thu gom khác có thể gửi yêu cầu.",
      [
        { text: "Không", style: "cancel" },
        {
          text: "Hủy yêu cầu",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                setCancellingOffer(true);
                await cancelMyCollectionOffer(String(offerId));
                showAppDialog(
                  "Đã hủy yêu cầu",
                  "Người dân đã được báo. Bài đăng mở lại cho người thu gom khác.",
                );
                router.back();
              } catch (err: any) {
                showAppDialog(
                  "Không hủy được",
                  err?.response?.data?.message || "Không hủy được yêu cầu thu gom.",
                );
              } finally {
                setCancellingOffer(false);
              }
            })();
          },
        },
      ],
    );
  };
  const parseImages = (images: any) => {
    if (Array.isArray(images)) {
      return images;
    }

    if (typeof images === "string") {
      return images
        .replace(/[{}]/g, "")
        .split(",")
        .map((img) => img.trim())
        .filter(Boolean);
    }

    return [];
  };
  const imageList =
    parseImages(post?.images).length > 0
      ? parseImages(post.images)
      : post?.image_url
        ? [post.image_url]
        : [];
  const formatPrice = (value: number | string | null) => {
    if (value == null || value === "") return null;

    const numericValue = Number(value);

    return Number.isFinite(numericValue)
      ? `${Math.round(numericValue).toLocaleString("vi-VN")} VND`
      : null;
  };
  const formatDate = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split("-");
    return year && month && day ? `${day}/${month}/${year}` : value;
  };
  const priceLabel = priceMaterial
    ? [
        formatPrice(priceMaterial.min_price),
        formatPrice(priceMaterial.max_price),
      ]
        .filter(Boolean)
        .join(" - ")
    : "";
  const userDescription = String(post?.caption || "").trim();
  const additionalDescription = String(post?.description || "").trim();
  const descriptionLines = (
    additionalDescription === userDescription ? "" : additionalDescription
  )
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const wasteTypeLabel: Record<string, string> = {
    plastic: "Nhựa",
    paper: "Giấy",
    metal: "Kim loại",
    glass: "Thủy tinh",
    organic: "Hữu cơ",
    electronic: "Điện tử",
    general: "Khác",
  };
  const normalizeStatus = (value: unknown) =>
    String(value || "")
      .toUpperCase()
      .replace(/[ -]/g, "_");
  const detailStatus = normalizeStatus(
    post?.collection_status || post?.status || post?.flow_status,
  );
  const isMyPendingOffer = post?.viewer_offer_status === "pending";
  const detailStatusLabel =
    detailStatus === "WAITING_COLLECTOR"
      ? isMyPendingOffer
        ? "Bạn đang gửi yêu cầu nhận đơn này"
        : isApprovedCollector && post?.has_pending_offer
          ? "Có người đang nhận đơn này"
          : "Chưa có người nhận"
      : detailStatus === "COLLECTING" || detailStatus === "IN_PROGRESS"
        ? isApprovedCollector &&
          (String(post?.viewer_offer_status || "").toLowerCase() === "accepted" ||
            String(post?.collector_id || "") === String(profile.userId || ""))
          ? "Bạn đang tiến hành thu gom bài đăng này"
          : "Đã có người nhận · Đang thu gom"
        : detailStatus === "COMPLETED"
          ? "Đã hoàn tất"
          : detailStatus === "CANCELLED"
            ? "Đã hủy"
            : "Đang cập nhật";
  const viewerOffer = String(post?.viewer_offer_status || "").toLowerCase();
  const postDeleted = Boolean(post?.deleted_at);
  const isOwner =
    String(post?.user_id || "") === String(profile.userId || "");
  const ownRequestClosed =
    viewerOffer === "rejected" || viewerOffer === "cancelled";
  const hidePickupActions =
    openedFromHistory ||
    postDeleted ||
    detailStatus === "CANCELLED" ||
    (ownRequestClosed && detailStatus !== "WAITING_COLLECTOR");
  const displayWasteType =
    wasteTypeLabel[String(post?.waste_type || "").toLowerCase()] ||
    post?.waste_type;
  const displayTitle = getLocalizedPostTitle(
    post,
    wasteCategories,
    displayWasteType,
  );
  const secondsAgo = Number(post?.seconds_ago);
  const postTime =
    Number.isFinite(secondsAgo) && post?.seconds_ago != null
      ? secondsAgo < 60
        ? "Vừa đăng"
        : secondsAgo < 3600
          ? `${Math.floor(secondsAgo / 60)} phút trước`
          : secondsAgo < 86400
            ? `${Math.floor(secondsAgo / 3600)} giờ trước`
            : `${Math.floor(secondsAgo / 86400)} ngày trước`
      : "Bài đăng thu gom";
  const rawAvatarUrl =
    post?.avatar_url ||
    post?.profile_image_url ||
    post?.profile_picture ||
    post?.avatar ||
    post?.user?.avatar_url ||
    post?.user?.profile_image_url ||
    post?.user?.avatar;
  const avatarUrl = rawAvatarUrl
    ? resolveAvatarDisplayUrl(rawAvatarUrl)
    : undefined;

  if (postLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text>
          {postLoadError ? "Không thể tải bài đăng" : "Không tìm thấy bài đăng"}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Quay lại"
        >
          <ChevronLeft size={24} color={COLORS.textDark} />
        </TouchableOpacity>
        <View style={styles.headerSpacer} />
        {openedFromNewNotice ? (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>Mới</Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isOwner && { paddingBottom: 72 },
          post?.viewer_offer_status === "pending" && { paddingBottom: 220 },
        ]}
      >
        {/* IMAGES */}
        <View style={styles.galleryContainer}>
          {imageList.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
              >
                {imageList.map((image: string, index: number) => (
                  <View
                    key={`${image}-${index}`}
                    style={{ width, alignItems: "center" }}
                  >
                    <View style={[styles.imageFrame, { width: width - 32 }]}>
                      <Image source={{ uri: image }} style={styles.image} />
                      {index === 0 && imageList.length > 1 && (
                        <View style={styles.imageBadge}>
                          <Text style={styles.imageBadgeText}>
                            1/{imageList.length}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </ScrollView>

              {imageList.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbnailRow}
                >
                  {imageList.map((image: string, index: number) => (
                    <Image
                      key={`${image}-thumbnail-${index}`}
                      source={{ uri: image }}
                      style={styles.thumbnail}
                    />
                  ))}
                </ScrollView>
              )}
            </>
          ) : (
            <View style={[styles.image, styles.emptyImage]}>
              <Package size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyImageText}>Chưa có hình ảnh</Text>
            </View>
          )}
        </View>

        <View style={styles.infoCard}>
          <View style={styles.authorRow}>
            <UserAvatar
              uri={avatarUrl}
              fallbackName={post.full_name}
              size={42}
              style={styles.avatar}
            />
            <View style={styles.authorDetails}>
              <Text style={styles.userName}>
                {post.full_name || "Người dùng"}
              </Text>
              <Text style={styles.postTime}>{postTime}</Text>
            </View>
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleBadgesRow}>
              <View
                style={[
                  styles.statusBadge,
                  detailStatus === "COLLECTING" ||
                  detailStatus === "IN_PROGRESS"
                    ? styles.statusBadgeCollecting
                    : detailStatus === "COMPLETED"
                      ? styles.statusBadgeCompleted
                      : null,
                ]}
              >
                <BadgeCheck
                  size={15}
                  color={
                    detailStatus === "COLLECTING" ||
                    detailStatus === "IN_PROGRESS"
                      ? "#1767B2"
                      : detailStatus === "COMPLETED"
                        ? "#047857"
                        : "#16845B"
                  }
                />
                <Text
                  style={[
                    styles.statusText,
                    detailStatus === "COLLECTING" ||
                    detailStatus === "IN_PROGRESS"
                      ? styles.statusTextCollecting
                      : detailStatus === "COMPLETED"
                        ? styles.statusTextCompleted
                        : null,
                  ]}
                >
                  {detailStatusLabel}
                </Text>
              </View>
              {!!displayWasteType && (
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>
                    {displayWasteType}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.titleGroup}>
              <Text style={styles.title}>{displayTitle}</Text>
            </View>
          </View>

          <View style={styles.priceBlock}>
            <Text style={styles.priceTitle}>Giá tham khảo</Text>
            {priceMaterial && priceLabel ? (
              <Text style={styles.priceValue}>
                {priceLabel}/{priceMaterial.unit}
              </Text>
            ) : (
              <Text style={styles.priceUnavailable}>
                {priceLoading
                  ? "Đang tải giá tham khảo..."
                  : priceLoadError
                    ? "Không tải được giá tham khảo"
                    : "Chưa có giá cho vật liệu này"}
              </Text>
            )}
          </View>

          <View style={styles.contactCard}>
            {!!post.quantity_value && (
              <View style={styles.contactRow}>
                <View style={[styles.featureIconWrap, styles.contactIconQty]}>
                  <Package size={18} color="#258052" />
                </View>
                <View style={styles.detailTextGroup}>
                  <Text style={styles.featureDetailLabel}>Số lượng</Text>
                  <Text style={styles.featureDetailValue}>
                    {post.quantity_value} {post.quantity_unit || ""}
                  </Text>
                </View>
              </View>
            )}

            {!!post.address && (
              <View style={styles.contactRow}>
                <View style={[styles.featureIconWrap, styles.contactIconLoc]}>
                  <MapPin size={18} color="#2563EB" />
                </View>
                <View style={styles.detailTextGroup}>
                  <Text style={styles.featureDetailLabel}>Địa chỉ</Text>
                  <Text style={styles.featureDetailValue}>{post.address}</Text>
                </View>
              </View>
            )}

            <View style={styles.contactRow}>
              <View style={[styles.featureIconWrap, styles.contactIconPhone]}>
                <Phone size={18} color="#DC2626" />
              </View>
              <View style={styles.detailTextGroup}>
                <Text style={styles.featureDetailLabel}>Số điện thoại</Text>
                <Text style={styles.featureDetailValue}>
                  {post.contact_phone
                    ? isApprovedCollector
                      ? post.contact_phone
                      : maskPhone(String(post.contact_phone))
                    : "Không có"}
                </Text>
              </View>
              {!!post.contact_phone && !hidePickupActions && !isOwner && (
                <TouchableOpacity
                  style={styles.callChip}
                  onPress={openPhone}
                  accessibilityRole="button"
                  accessibilityLabel="Gọi điện người đăng"
                >
                  <Phone size={14} color="#FFFFFF" />
                  <Text style={styles.callChipText}>Gọi</Text>
                </TouchableOpacity>
              )}
            </View>

            {!!(post.start_date || post.end_date || post.created_at) && (
              <View style={[styles.contactRow, styles.contactRowLast]}>
                <View style={[styles.featureIconWrap, styles.contactIconDate]}>
                  <CalendarDays size={18} color="#7C3AED" />
                </View>
                <View style={styles.detailTextGroup}>
                  <Text style={styles.featureDetailLabel}>
                    {post.start_date || post.end_date
                      ? "Thời gian thu gom"
                      : "Ngày đăng"}
                  </Text>
                  <Text style={styles.featureDetailValue}>
                    {post.start_date || post.end_date
                      ? `${
                          post.start_date
                            ? formatDate(post.start_date)
                            : "Chưa xác định"
                        }${
                          post.end_date ? ` → ${formatDate(post.end_date)}` : ""
                        }`
                      : formatDate(post.created_at)}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {!!post.address && (
            <View style={styles.locationSection}>
              <View style={styles.mapFrame}>
                <CollectionPostLocationMap
                  coordinate={locationCoordinate}
                  address={post.address}
                  loading={locationMapLoading}
                  error={locationMapError}
                />
              </View>
            </View>
          )}

          {!!(userDescription || descriptionLines.length > 0) && (
            <View style={styles.descriptionBlock}>
              <Text style={styles.detailLabel}>Mô tả</Text>
              {!!userDescription && (
                <Text style={styles.userDescription}>{userDescription}</Text>
              )}
              <View style={styles.descriptionList}>
                {descriptionLines.map((line, index) => (
                  <View key={`${index}-${line}`} style={styles.descriptionItem}>
                    <View style={styles.descriptionBullet} />
                    <Text style={styles.description}>{line}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* SOCIAL ACTIONS */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
            <Heart
              size={22}
              color={liked ? "#FF3040" : COLORS.textDark}
              fill={liked ? "#FF3040" : "transparent"}
            />

            <Text
              style={[
                styles.actionText,

                liked && {
                  color: "#FF3040",
                },
              ]}
            >
              Thích
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <MessageCircle size={22} color={COLORS.textDark} />

            <Text style={styles.actionText}>Bình luận</Text>
          </TouchableOpacity>
        </View>

        {/* SOCIAL COUNT */}
        <View style={styles.socialInfo}>
          <Text style={styles.socialText}>❤️ {likesCount}</Text>

          <Text style={styles.socialText}>💬 {commentsCount}</Text>
        </View>

        {/* COMMENTS */}
        <View style={styles.commentSection}>
          <Text style={styles.commentTitle}>Bình luận</Text>

          {/* INPUT */}
          <View style={styles.commentInputRow}>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Viết bình luận..."
              style={styles.commentInput}
            />

            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendComment}
            >
              <Send size={18} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* COMMENT LIST */}
          {comments.map((item: any) => {
            const rawCommentAvatar =
              item.avatar_url ||
              item.avatarUrl ||
              item.profile_image_url ||
              item.profile_picture;
            const commentAvatarUrl = rawCommentAvatar
              ? resolveAvatarDisplayUrl(rawCommentAvatar)
              : undefined;
            const commentUserName =
              item.full_name || item.fullName || "Người dùng";

            return (
              <View key={item.id} style={styles.commentItem}>
                <UserAvatar
                  uri={commentAvatarUrl}
                  fallbackName={commentUserName}
                  size={42}
                  style={styles.commentAvatar}
                />

                <View style={styles.commentBubble}>
                  <Text style={styles.commentUser}>{commentUserName}</Text>

                  <Text style={styles.commentContent}>{item.content}</Text>
                </View>
                {String(item.user_id || "") === String(profile.userId || "") ? (
                  <TouchableOpacity
                    accessibilityLabel="Xóa bình luận"
                    onPress={() => handleDeleteComment(String(item.id))}
                  >
                    <Trash2 size={16} color="#B91C1C" />
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* ACCEPT / CONTACT */}
      {postDeleted && isOwner ? (
        <View style={styles.pendingActionBar}>
          <Text style={styles.deletedHint}>Bài đăng đã bị xóa</Text>
          <TouchableOpacity style={styles.acceptButton} onPress={handleRestorePost}>
            <Text style={styles.acceptText}>Đăng lại</Text>
          </TouchableOpacity>
        </View>
      ) : hidePickupActions ? null : isOwner ? (
        <View style={[styles.bottomBar, styles.ownerBottomBar]}>
          <TouchableOpacity
            style={styles.backChip}
            onPress={() => router.back()}
            accessibilityLabel="Quay lại"
          >
            <ChevronLeft size={16} color="#087653" />
            <Text style={styles.backChipText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      ) : post?.viewer_offer_status === "pending" ? (
        <View style={styles.pendingActionBar}>
          <TouchableOpacity
            style={[styles.callButton, styles.pendingCallButton]}
            onPress={openPhone}
          >
            <Phone size={18} color="#FFF" />
            <Text style={styles.acceptText}>Liên hệ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.cancelOfferButton, cancellingOffer && { opacity: 0.7 }]}
            onPress={cancelPendingOffer}
            disabled={cancellingOffer}
          >
            <Text style={styles.cancelOfferText}>
              {cancellingOffer ? "Đang hủy..." : "Hủy yêu cầu thu gom"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomBar}>
          {!!post?.contact_phone && (
            <TouchableOpacity style={styles.callButton} onPress={openPhone}>
              <Phone size={18} color="#FFF" />
              <Text style={styles.acceptText}>Gọi điện</Text>
            </TouchableOpacity>
          )}
          {isApprovedCollector && post?.has_pending_offer ? (
            <View style={styles.lockedOfferNote}>
              <Text style={styles.lockedOfferText}>Có người đang nhận đơn này</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.acceptButton, sendingOffer && { opacity: 0.7 }]}
              onPress={handleAccept}
              disabled={sendingOffer}
            >
              <Truck size={20} color="#FFF" />
              <Text style={styles.acceptText}>
                {sendingOffer ? "Đang gửi..." : "Nhận thu gom ngay"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    paddingHorizontal: 18,
    paddingTop: 2,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    paddingTop: 12,
    paddingBottom: 150,
  },

  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  headerSpacer: {
    flex: 1,
  },
  newBadge: {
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

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
    paddingHorizontal: 2,
  },

  authorDetails: {
    flex: 1,
    marginLeft: 12,
  },

  userName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textDark,
  },

  postTime: {
    color: COLORS.textMuted,
    marginTop: 3,
    fontSize: 12,
  },

  imageFrame: {
    height: 330,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#E5EFE8",
    shadowColor: "#164B32",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },

  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  emptyImage: {
    width: "90%",
    height: 260,
    backgroundColor: "#E8EEE8",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 10,
  },

  emptyImageText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },

  infoCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 28,
    padding: 22,
    borderWidth: 1,
    borderColor: "#E3F1E8",
    shadowColor: "#245A3C",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },

  titleRow: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 2,
  },

  titleBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  titleGroup: {
    flex: 1,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textMuted,
    marginTop: 3,
  },

  title: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "800",
    color: "#173D2B",
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFF1D8",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 22,
  },

  statusText: {
    color: "#A95708",
    fontSize: 11,
    fontWeight: "800",
    flexShrink: 1,
  },
  statusBadgeCollecting: {
    backgroundColor: "#E0F0FF",
  },
  statusTextCollecting: {
    color: "#1767B2",
  },
  statusBadgeCompleted: {
    backgroundColor: "#D1FAE5",
  },
  statusTextCompleted: {
    color: "#047857",
  },

  categoryBadge: {
    backgroundColor: "#E5F0E9",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },

  categoryBadgeText: {
    color: "#315B43",
    fontSize: 13,
    fontWeight: "700",
  },

  priceBlock: {
    borderRadius: 22,
    backgroundColor: "#eaeedc83",
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#eaeedc83",
  },

  priceTitle: {
    fontSize: 12,
    color: "#818134",
    fontWeight: "700",
  },

  priceValue: {
    color: "#813d30",
    fontSize: 18,
    lineHeight: 31,
    fontWeight: "800",
    marginTop: 4,
  },

  priceUnavailable: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    marginBottom: 15,
  },

  locationSection: {
    marginTop: 8,
    marginBottom: 20,
    gap: 12,
  },

  mapFrame: {
    overflow: "hidden",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCEDE1",
    backgroundColor: "#F1F8F3",
  },

  featureDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginBottom: 4,
  },

  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5F2E9",
  },

  detailTextGroup: {
    flex: 1,
  },

  featureDetailLabel: {
    color: "#568065",
    fontWeight: "700",
    fontSize: 12,
    marginBottom: 5,
  },

  featureDetailValue: {
    color: "#173D2B",
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "700",
  },

  contactCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5F1E8",
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 12,
    shadowColor: "#0F3D28",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF5F0",
  },

  contactRowLast: {
    borderBottomWidth: 0,
  },

  contactIconQty: {
    backgroundColor: "#E5F2E9",
  },

  contactIconLoc: {
    backgroundColor: "#DBEAFE",
  },

  contactIconPhone: {
    backgroundColor: "#FEE2E2",
  },

  contactIconDate: {
    backgroundColor: "#EDE9FE",
  },

  callChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#16A34A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  callChipText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },

  detailLabel: {
    color: COLORS.textDark,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 2,
  },

  descriptionBlock: {
    backgroundColor: "#F0F8F2",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E5F1E8",
    padding: 18,
    marginTop: 10,
  },

  descriptionList: {
    marginTop: 10,
    gap: 9,
  },

  descriptionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },

  descriptionBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
    backgroundColor: "#3B8A5E",
  },

  description: {
    flex: 1,
    color: COLORS.textMuted,
    lineHeight: 20,
  },

  userDescription: {
    color: COLORS.textMuted,
    lineHeight: 21,
    marginTop: 8,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },

  metaText: {
    color: COLORS.textMuted,
    flex: 1,
    lineHeight: 22,
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "transparent",
    paddingVertical: 4,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    gap: 10,
  },

  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#EAF4F0",
    paddingVertical: 15,
    borderRadius: 24,
  },

  actionText: {
    color: COLORS.textDark,
    fontWeight: "600",
  },

  socialInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginTop: 16,
  },

  socialText: {
    color: COLORS.textMuted,
    fontWeight: "600",
  },

  commentSection: {
    marginTop: 24,
    paddingHorizontal: 20,
  },

  commentTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 18,
    color: COLORS.textDark,
  },

  commentInputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  commentInput: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginRight: 12,
  },

  sendButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  commentItem: {
    flexDirection: "row",
    marginBottom: 18,
  },

  commentAvatar: {
    marginRight: 12,
  },

  commentBubble: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 14,
  },

  commentUser: {
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 6,
  },

  commentContent: {
    color: COLORS.textMuted,
    lineHeight: 22,
  },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexDirection: "row",
    gap: 10,
  },

  acceptButton: {
    flex: 1.1,
    backgroundColor: "#16A34A",
    borderRadius: 24,
    paddingVertical: 19,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },

  deletedHint: {
    textAlign: "center",
    color: "#B91C1C",
    fontWeight: "700",
    marginBottom: 8,
  },
  pendingActionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 10,
  },

  bottomBarRow: {
    flexDirection: "row",
    gap: 10,
  },

  cancelOfferButton: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FFF5F5",
    alignItems: "center",
    justifyContent: "center",
  },

  cancelOfferText: {
    color: "#B91C1C",
    fontWeight: "800",
    fontSize: 14,
  },

  lockedOfferNote: {
    flex: 1.4,
    borderRadius: 24,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 14,
  },

  lockedOfferText: {
    color: "#B45309",
    fontWeight: "800",
    fontSize: 13,
    textAlign: "center",
  },

  pendingCallButton: {
    flex: 0,
    width: "100%",
  },
  callButton: {
    flex: 0.9,
    backgroundColor: "#16A34A",
    borderRadius: 24,
    paddingVertical: 19,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },

  ownerBottomBar: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  backChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#E7F6EF",
  },
  backChipText: {
    color: "#087653",
    fontWeight: "800",
    fontSize: 13,
  },
  acceptText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 15,
  },
  galleryContainer: {
    marginBottom: 16,
  },

  imageBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "rgba(15, 35, 25, 0.72)",
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
  },

  imageBadgeText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 16,
  },

  thumbnailRow: {
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 10,
  },

  thumbnail: {
    width: 82,
    height: 82,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#D9E9DE",
    marginRight: 2,
  },
});
