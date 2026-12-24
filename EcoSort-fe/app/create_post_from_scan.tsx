import React, { useCallback, useEffect, useState } from "react";

import { ScrollView, StyleSheet, Alert, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import * as Location from "expo-location";

import { createCollectionPost } from "../services/collection_post.service";
import { postWaste } from "../services/waste_action.service";

import COLORS from "../constants/colors";

/* COMPONENTS */
import CreatePostHeader from "../components/post/CreatePostHeader";

import CaptionSection from "../components/post/CaptionSection";

import ScrapMaterialSelector from "../components/post/ScrapMaterialSelector";

import QuantitySection from "../components/post/QuantitySection";

import MultiImageSection from "../components/post/MultiImageSection";

import CurrentLocationCard from "../components/post/CurrentLocationCard";

import LocationSection from "../components/post/LocationSection";

import DateRangeSection from "../components/post/DateRangeSection";

import ContactSection from "../components/post/ContactSection";

import DescriptionSection from "../components/post/DescriptionSection";

import GreenImpactCard from "../components/post/GreenImpactCard";

import SubmitPostButton from "../components/post/SubmitPostButton";
import { uploadImage } from "../services/upload.service";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "../services/scrap_material.service";

const normalizeMaterialName = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("vi")
    .trim();

export default function CreatePostFromScanScreen() {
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

  const imageUri = params.imageUri as string;
  const detectedMaterialId = Number(itemData?.scrapMaterialId);
  const detectedWasteItemId = Number(itemData?.wasteItemId);
  const detectedMaterialName = normalizeMaterialName(itemData?.name);

  /* LOADING */
  const [loading, setLoading] = useState(false);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsError, setMaterialsError] = useState("");
  const [scrapMaterials, setScrapMaterials] = useState<ScrapMaterialPrice[]>(
    [],
  );
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<number[]>(
    Number.isInteger(detectedMaterialId) && detectedMaterialId > 0
      ? [detectedMaterialId]
      : [],
  );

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
  const title = itemData?.name ? `Cần thu gom ${itemData.name}` : "";
  const selectedMaterials = scrapMaterials.filter((material) =>
    selectedMaterialIds.includes(material.id),
  );

  useEffect(() => {
    let active = true;
    getScrapMaterialPrices()
      .then((materials) => {
        if (!active) return;
        const availableMaterials = Array.isArray(materials) ? materials : [];
        setScrapMaterials(availableMaterials);
        setSelectedMaterialIds((previous) => {
          const availableIds = new Set(
            availableMaterials.map((material) => material.id),
          );
          const availableSelection = previous.filter((id) =>
            availableIds.has(id),
          );
          if (availableSelection.length) return availableSelection;

          const detectedMaterial =
            availableMaterials.find(
              (material) =>
                Number.isInteger(detectedMaterialId) &&
                detectedMaterialId > 0 &&
                material.id === detectedMaterialId,
            ) ||
            availableMaterials.find(
              (material) =>
                Number.isInteger(detectedWasteItemId) &&
                detectedWasteItemId > 0 &&
                Number(material.waste_item_id) === detectedWasteItemId,
            ) ||
            availableMaterials.find((material) => {
              const names = [
                material.name,
                material.name_vi,
                material.display_name,
              ];
              return (
                detectedMaterialName &&
                names.some(
                  (name) =>
                    normalizeMaterialName(name) === detectedMaterialName,
                )
              );
            });
          return detectedMaterial ? [detectedMaterial.id] : [];
        });
        setMaterialsError("");
      })
      .catch((error) => {
        console.error("LOAD SCAN POST MATERIALS ERROR:", error);
        if (active) {
          setMaterialsError("Không thể tải danh sách phế liệu.");
        }
      })
      .finally(() => {
        if (active) setMaterialsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [detectedMaterialId, detectedMaterialName, detectedWasteItemId]);

  /* GET LOCATION */
  const getCurrentLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Lỗi", "Không có quyền truy cập vị trí");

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
      if (selectedMaterials.length === 0) {
        Alert.alert("Thiếu thông tin", "Vui lòng chọn ít nhất một vật liệu");

        return;
      }

      if (!address.trim()) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập địa chỉ");

        return;
      }

      if (!startDate.trim() || !endDate.trim()) {
        Alert.alert(
          "Thiếu thông tin",
          "Vui lòng chọn đầy đủ thời gian thu gom.",
        );

        return;
      }

      if (!contactPhone.trim()) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập số điện thoại");

        return;
      }

      if (!(Number(quantity) > 0)) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập khối lượng lớn hơn 0");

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
          title?.trim() ||
          (itemData?.name
            ? `Cần thu gom ${itemData.name.toUpperCase()}`
            : "Bài đăng thu gom"),

        caption,

        description: normalizedDescription,

        wasteType: selectedMaterials.map((material) => material.name).join(", "),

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

      console.log("CREATE POST PAYLOAD:", payload);

      await createCollectionPost(payload);
      const scanId = params.scanId ? Number(params.scanId) : NaN;
      if (Number.isFinite(scanId) && scanId > 0) {
        try {
          await postWaste(scanId);
        } catch (markErr) {
          console.log("MARK SCAN POSTED ERROR:", markErr);
        }
      }

      Alert.alert(
        "Bài đăng đã được gửi!",
        "Bài viết của bạn đã được tiếp nhận và đang chờ admin xác nhận. Sau khi duyệt, bài sẽ xuất hiện trên bảng tin thu gom của ứng dụng.",
      );

      router.replace("/collection_post");
    } catch (err: any) {
      console.log("CREATE POST ERROR:", err?.response?.data || err.message);
      const message = err?.response?.data?.message || "Không thể tạo bài đăng";
      Alert.alert("Lỗi", message);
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
            title: "Tạo bài đăng",
            headerTitle: "Tạo bài đăng",
            headerBackTitle: "Quay lại",
            headerTintColor: "#12332B",
            headerShadowVisible: false,
            headerStyle: { backgroundColor: "#F0F8F4" },

            headerTitleStyle: {
              fontSize: 18,
              fontWeight: "800",
            },
          }}
        />
        {/* HEADER */}
        <CreatePostHeader />

        {/* IMAGES */}
        <MultiImageSection images={images} setImages={setImages} />

        {/* MATERIALS */}
        <ScrapMaterialSelector
          materials={scrapMaterials}
          selectedIds={selectedMaterials.map((material) => material.id)}
          onToggle={(id) =>
            setSelectedMaterialIds((previous) =>
              previous.includes(id)
                ? previous.filter((selectedId) => selectedId !== id)
                : [...previous, id],
            )
          }
          loading={materialsLoading}
          error={materialsError}
          suggestedCategory={
            itemData?.categoryDisplayName || itemData?.category
          }
        />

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

        {/* ADDITIONAL NOTES */}
        <DescriptionSection
          description={description}
          setDescription={setDescription}
        />

        {/* GREEN IMPACT */}
        <GreenImpactCard />
      </ScrollView>

      {/* BOTTOM BUTTON */}
      <View style={styles.bottomBar}>
        <SubmitPostButton loading={loading} onSubmit={handleSubmit} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 150,
    gap: 12,
  },

  bottomBar: {
    position: "absolute",

    bottom: 0,

    left: 0,

    right: 0,

    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,

    backgroundColor: COLORS.background,

    borderTopWidth: 1,

    borderColor: COLORS.border,
  },
});
