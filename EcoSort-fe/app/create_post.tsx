import React, { useCallback, useEffect, useState } from "react";

import {
  ScrollView,
  StyleSheet,
  View,
  ActivityIndicator,
  Text,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import * as Location from "expo-location";

import {
  createCollectionPost,
  getCollectionPostById,
  updateMyCollectionPost,
} from "../services/collection_post.service";
import { postWaste } from "../services/waste_action.service";

import COLORS from "../constants/colors";
import { showAppDialog } from "@/components/ui/AppDialog";

/* COMPONENTS */
import CreatePostHeader from "../components/post/CreatePostHeader";

import CaptionSection from "../components/post/CaptionSection";

import ScrapMaterialSelector from "../components/post/ScrapMaterialSelector";

import QuantitySection from "../components/post/QuantitySection";

import MultiImageSection from "../components/post/MultiImageSection";

import CurrentLocationCard from "../components/post/CurrentLocationCard";

import LocationSection from "../components/post/LocationSection";

import LocationMapPicker from "../components/post/LocationMapPicker";

import DateRangeSection from "../components/post/DateRangeSection";

import ContactSection from "../components/post/ContactSection";

import GreenImpactCard from "../components/post/GreenImpactCard";

import SubmitPostButton from "../components/post/SubmitPostButton";
import { uploadImage } from "../services/upload.service";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
  scrapPriceMatchesWasteType,
} from "../services/scrap_material.service";

export default function CreatePostScreen() {
  const router = useRouter();

  const params = useLocalSearchParams();

  const itemData = (() => {
    const raw = params.itemData;
    if (!raw) return null;
    if (typeof raw === "object") return raw as Record<string, any>;
    try {
      return JSON.parse(String(raw));
    } catch {
      return null;
    }
  })();
  const isScanFlow = Boolean(itemData || params.scanId);
  const detectedMaterialId = Number(itemData?.scrapMaterialId);
  const detectedWasteItemId = Number(itemData?.wasteItemId);

  const imageUri = params.imageUri as string;
  const editPostId = typeof params.postId === "string" ? params.postId : "";
  const [savedTitle, setSavedTitle] = useState("");
  const [storedWasteType, setStoredWasteType] = useState("");

  /* LOADING */
  const [loading, setLoading] = useState(false);
  const [scrapPrices, setScrapPrices] = useState<ScrapMaterialPrice[]>([]);
  const [pricesLoading, setPricesLoading] = useState(true);
  const [scrapPricesError, setScrapPricesError] = useState("");
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<number[]>([]);
  const [materialSelectionTouched, setMaterialSelectionTouched] =
    useState(false);

  /* LOCATION */
  const [latitude, setLatitude] = useState<number | null>(null);

  const [longitude, setLongitude] = useState<number | null>(null);

  /* POST DATA */
  const [caption, setCaption] = useState("");

  const [images, setImages] = useState<string[]>(imageUri ? [imageUri] : []);

  const [quantity, setQuantity] = useState("");

  const unit = "kg";

  const [address, setAddress] = useState("");

  const [startDate, setStartDate] = useState("");

  const [endDate, setEndDate] = useState("");

  const [contactPhone, setContactPhone] = useState("");

  const [description, setDescription] = useState(itemData?.action || "");

  useEffect(() => {
    if (!editPostId) return;
    let active = true;
    getCollectionPostById(editPostId)
      .then((post: any) => {
        if (!active || !post) return;
        setSavedTitle(String(post.title || ""));
        setCaption(post.caption || "");
        setStoredWasteType(String(post.waste_type || ""));
        const qty = post.quantity_value ?? post.quantity;
        setQuantity(qty != null && qty !== "" ? String(qty) : "");
        setAddress(post.address || "");
        setLatitude(post.latitude != null ? Number(post.latitude) : null);
        setLongitude(post.longitude != null ? Number(post.longitude) : null);
        setStartDate(
          post.start_date ? String(post.start_date).slice(0, 10) : "",
        );
        setEndDate(post.end_date ? String(post.end_date).slice(0, 10) : "");
        setContactPhone(post.contact_phone || "");
        setDescription(post.description || "");
        const imgs =
          Array.isArray(post.images) && post.images.length
            ? post.images
            : post.image_url
              ? [post.image_url]
              : [];
        setImages(imgs);
      })
      .catch(() => {
        if (active) showAppDialog("Lỗi", "Không tải được bài đăng để sửa.");
      });
    return () => {
      active = false;
    };
  }, [editPostId]);

  useEffect(() => {
    let active = true;
    getScrapMaterialPrices()
      .then((data) => {
        if (active) {
          setScrapPrices(Array.isArray(data) ? data : []);
          setScrapPricesError("");
        }
      })
      .catch((error) => {
        console.error("LOAD POST PRICE SUGGESTIONS ERROR:", error);
        if (active) {
          setScrapPricesError("Không thể tải danh mục vật liệu phế liệu.");
        }
      })
      .finally(() => {
        if (active) setPricesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);


  const normalizePriceText = (value: unknown) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("vi")
      .trim();

  const detectedMaterialName = normalizePriceText(itemData?.name);
  const detectedMaterialById = scrapPrices.find(
    (item) =>
      Number.isInteger(detectedMaterialId) &&
      detectedMaterialId > 0 &&
      item.id === detectedMaterialId,
  );
  const detectedMaterialByWasteItemId = scrapPrices.find(
    (item) =>
      Number.isInteger(detectedWasteItemId) &&
      detectedWasteItemId > 0 &&
      Number(item.waste_item_id) === detectedWasteItemId,
  );
  const detectedMaterialIds = detectedMaterialById
    ? [detectedMaterialById.id]
    : detectedMaterialByWasteItemId
      ? [detectedMaterialByWasteItemId.id]
      : detectedMaterialName
        ? scrapPrices
            .filter((item) =>
              [
                item.name,
                item.name_vi,
                item.display_name,
              ].some(
                (name) =>
                  normalizePriceText(name) === detectedMaterialName,
              ),
            )
            .map((item) => item.id)
        : [];

  const storedTypes = storedWasteType
    .split(",")
    .map(normalizePriceText)
    .filter(Boolean);
  const storedMaterialIds = [
    ...new Set(
      storedTypes.flatMap((type) => {
        const exact = scrapPrices.find((item) =>
          [item.name, item.name_vi, item.display_name, item.ai_label].some(
            (name) => normalizePriceText(name) === type,
          ),
        );
        if (exact) return [exact.id];
        const matched = scrapPrices.find((item) =>
          scrapPriceMatchesWasteType(item, type),
        );
        return matched ? [matched.id] : [];
      }),
    ),
  ];
  const defaultMaterialIds = editPostId
    ? storedMaterialIds
    : detectedMaterialIds;
  const activeMaterialIds = materialSelectionTouched
    ? selectedMaterialIds
    : defaultMaterialIds;
  const selectedMaterials = scrapPrices.filter((item) =>
    activeMaterialIds.includes(item.id),
  );
  const wasteType =
    selectedMaterials.map((item) => item.name).join(", ") ||
    storedWasteType ||
    String(itemData?.name || "");
  const toggleMaterial = (id: number) => {
    const currentIds = materialSelectionTouched
      ? selectedMaterialIds
      : storedMaterialIds;
    setSelectedMaterialIds(
      currentIds.includes(id)
        ? currentIds.filter((selectedId) => selectedId !== id)
        : [...currentIds, id],
    );
    setMaterialSelectionTouched(true);
  };


  const selectedPriceItems = scrapPrices.filter((item) =>
    scrapPriceMatchesWasteType(item, wasteType),
  );

  const selectedUnit =
    selectedPriceItems.find((item) => item.unit)?.unit || "kg";
  const sameUnitPriceItems = selectedPriceItems.filter(
    (item) => (item.unit || "kg") === selectedUnit,
  );
  const suggestedMin = sameUnitPriceItems
    .map((item) => Number(item.min_price))
    .filter((value) => Number.isFinite(value) && value >= 0);
  const suggestedMax = sameUnitPriceItems
    .map((item) => Number(item.max_price))
    .filter((value) => Number.isFinite(value) && value >= 0);
  const suggestedUnit = selectedUnit;
  // Bảng giá quản trị lưu trực tiếp theo VND, không nhân thêm 1.000.
  const formatSuggestedPrice = (value: number) =>
    `${value.toLocaleString("vi-VN")}đ`;
  const title = itemData?.name ? `Cần thu gom ${itemData.name}` : "";

  /* GET LOCATION */
  const getCurrentLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        showAppDialog("Lỗi", "Không có quyền truy cập vị trí");

        return;
      }

      const location = await Location.getCurrentPositionAsync({});

      const lat = location.coords.latitude;

      const lng = location.coords.longitude;

      setLatitude(lat);

      setLongitude(lng);

      /* REVERSE GEOCODE */
      const addressResponse = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      if (addressResponse.length > 0) {
        const place = addressResponse[0];

        const fullAddress = `
${place.name || ""}
${place.street || ""}
${place.district || ""}
${place.city || ""}
`
          .replace(/\s+/g, " ")
          .trim();

        setAddress(fullAddress);
      }
    } catch (err) {
      console.log("LOCATION ERROR:", err);
    }
  }, [setLatitude, setLongitude, setAddress]);

  useEffect(() => {
    void Promise.resolve().then(getCurrentLocation);
  }, [getCurrentLocation]);

  /* SUBMIT */
  const handleSubmit = async () => {
    try {
      if (selectedMaterials.length === 0 && !storedWasteType.trim()) {
        showAppDialog(
          "Thiếu thông tin",
          "Vui lòng chọn ít nhất một loại vật liệu",
        );

        return;
      }

      if (!address) {
        showAppDialog("Thiếu thông tin", "Vui lòng nhập địa chỉ");

        return;
      }

      if (!contactPhone.trim()) {
        showAppDialog("Thiếu thông tin", "Vui lòng nhập số điện thoại");

        return;
      }

      if (!(Number(quantity) > 0)) {
        showAppDialog("Thiếu thông tin", "Vui lòng nhập khối lượng lớn hơn 0");

        return;
      }

      setLoading(true);
      const normalizedStartDate = startDate?.trim() ? startDate : null;
      const normalizedEndDate = endDate?.trim() ? endDate : null;
      const normalizedDescription = description?.trim() ? description : null;

      /* UPLOAD ALL IMAGES */
      const uploadedImages = await Promise.all(
        images.map(async (img) => {
          /* already uploaded */
          if (img.startsWith("http")) {
            return img;
          }

          return await uploadImage(img);
        }),
      );

      console.log("UPLOADED IMAGES:", uploadedImages);

      const payload = {
        scanId: params.scanId ? Number(params.scanId) : null,

        title:
          savedTitle.trim() ||
          title?.trim() ||
          (itemData?.name
            ? `Cần thu gom ${itemData.name.toUpperCase()}`
            : "Bài đăng thu gom"),

        caption,

        description: normalizedDescription,

        wasteType:
          selectedMaterials.map((item) => item.name).join(", ") ||
          storedWasteType.trim(),

        quantityValue: Number(quantity || 0),

        quantityUnit: unit,

        images: uploadedImages,

        imageUrl: uploadedImages?.[0] || "",

        address,

        latitude,

        longitude,

        startDate: normalizedStartDate,

        endDate: normalizedEndDate,

        contactPhone,

        ecoPoints: itemData?.matchPercentage || 0,
      };

      if (editPostId) {
        await updateMyCollectionPost(editPostId, payload);
        showAppDialog("Đã lưu", "Thông tin bài đăng đã được cập nhật.", [
          { text: "OK", onPress: () => router.back() },
        ]);
        return;
      }

      await createCollectionPost(payload);
      const scanId = params.scanId ? Number(params.scanId) : NaN;
      if (Number.isFinite(scanId) && scanId > 0) {
        try {
          await postWaste(scanId);
        } catch (markErr) {
          console.log("MARK SCAN POSTED ERROR:", markErr);
        }
      }
      showAppDialog(
        "Bài đăng đã được gửi!",
        "Bài viết của bạn đã được tiếp nhận và đang chờ admin xác nhận. Sau khi duyệt, bài sẽ xuất hiện trên bảng tin thu gom của ứng dụng.",
      );

      router.replace("/collection_post");
    } catch (err: any) {
      console.log("CREATE POST ERROR:", err?.response?.data || err.message);
      const message = err?.response?.data?.message || "Không thể tạo bài đăng";
      showAppDialog("Lỗi", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Stack.Screen
          options={{
            headerShown: true,

            title: editPostId ? "Chỉnh sửa bài đăng" : "Tạo bài đăng",

            headerTitle: editPostId ? "Chỉnh sửa bài đăng" : "Tạo bài đăng",

            headerBackTitle: "Quay lại",

            headerTintColor: "#111827",

            headerShadowVisible: false,

            headerStyle: {
              backgroundColor: "#F4F7F6",
            },

            headerTitleStyle: {
              fontSize: 18,
              fontWeight: "800",
            },
          }}
        />
        {/* Chỉ hiện tiến trình 3 bước khi đi từ màn hình quét rác */}
        {itemData || params.scanId ? <CreatePostHeader /> : null}

        {/* IMAGES */}
        <MultiImageSection images={images} setImages={setImages} />

        {/* MATERIALS */}
        <ScrapMaterialSelector
          materials={scrapPrices}
          selectedIds={selectedMaterials.map((item) => item.id)}
          onToggle={toggleMaterial}
          loading={pricesLoading}
          error={scrapPricesError}
          suggestedCategory={
            isScanFlow
              ? itemData?.categoryDisplayName || itemData?.category
              : undefined
          }
        />

        {/* SCRAP PRICE SUGGESTION */}
        <View style={styles.priceSuggestion}>
          <Text style={styles.priceSuggestionTitle}>
            Giá phế liệu tham khảo
          </Text>
          {pricesLoading ? (
            <View style={styles.priceLoadingRow}>
              <ActivityIndicator size="small" color="#16845B" />
              <Text style={styles.priceSuggestionText}>
                Đang tải bảng giá...
              </Text>
            </View>
          ) : suggestedMin.length || suggestedMax.length ? (
            <>
              <Text style={styles.priceSuggestionValue}>
                {suggestedMin.length && suggestedMax.length
                  ? `${formatSuggestedPrice(Math.min(...suggestedMin))} – ${formatSuggestedPrice(Math.max(...suggestedMax))}`
                  : suggestedMin.length
                    ? `Từ ${formatSuggestedPrice(Math.min(...suggestedMin))}`
                    : `Đến ${formatSuggestedPrice(Math.max(...suggestedMax))}`}
                /{suggestedUnit}
              </Text>
              <Text style={styles.priceSuggestionText}>
                Giá mang tính tham khảo; giá thực tế có thể thay đổi theo chất
                lượng và khối lượng.
              </Text>
            </>
          ) : (
            <Text style={styles.priceSuggestionText}>
              Chưa có giá tham khảo cho nhóm vật liệu này.
            </Text>
          )}
        </View>

        {/* QUANTITY */}
        <QuantitySection
          quantity={quantity}
          setQuantity={setQuantity}
          unit={unit}
        />

        {/* LOCATION CARD */}
        <CurrentLocationCard address={address} onRefresh={getCurrentLocation} />

        {/* LOCATION INPUT */}
        <LocationSection
          address={address}
          setAddress={setAddress}
          onGetCurrentLocation={getCurrentLocation}
        />

        {/* PICK LOCATION ON MAP */}
        <LocationMapPicker
          latitude={latitude}
          longitude={longitude}
          onPicked={(lat, lng, pickedAddress) => {
            setLatitude(lat);
            setLongitude(lng);
            if (pickedAddress) setAddress(pickedAddress);
          }}
        />

        {/* COLLECTION TIME */}
        <DateRangeSection
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
        />

        {/* CONTACT */}
        <ContactSection
          contactPhone={contactPhone}
          setContactPhone={setContactPhone}
        />

        {/* CAPTION */}
        <CaptionSection caption={caption} setCaption={setCaption} />

        {/* GREEN IMPACT */}
        <GreenImpactCard />
      </ScrollView>

      {/* BOTTOM BUTTON */}
      <View style={styles.bottomBar}>
        <SubmitPostButton
          loading={loading}
          onSubmit={handleSubmit}
          label={editPostId ? "Lưu bài đăng" : undefined}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  priceSuggestion: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DCECE3",
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 7,
    shadowColor: "#174C35",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  priceSuggestionTitle: {
    color: "#52675C",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  priceSuggestionValue: {
    color: "#087F5B",
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "900",
  },
  priceSuggestionText: {
    color: "#718078",
    fontSize: 12,
    lineHeight: 18,
  },
  priceLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 180,
    gap: 20,
  },

  bottomBar: {
    position: "absolute",

    bottom: 0,

    left: 0,

    right: 0,

    paddingHorizontal: 20,

    paddingTop: 18,

    paddingBottom: 40,

    backgroundColor: COLORS.background,

    borderTopWidth: 1,

    borderColor: COLORS.border,
  },
});
