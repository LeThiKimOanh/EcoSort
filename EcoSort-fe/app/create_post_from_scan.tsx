import React, { useCallback, useEffect, useState } from "react";

import { ScrollView, StyleSheet, Alert, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import * as Location from "expo-location";

import { createCollectionPost } from "../services/collection_post.service";

import COLORS from "../constants/colors";

/* COMPONENTS */
import CreatePostHeader from "../components/post/CreatePostHeader";

import CaptionSection from "../components/post/CaptionSection";

import WasteTypeSelector from "../components/post/WasteTypeSelector";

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

export default function CreatePostFromScanScreen() {
  const router = useRouter();

  const params = useLocalSearchParams();

  const itemData = params.itemData
    ? JSON.parse(params.itemData as string)
    : null;

  const imageUri = params.imageUri as string;

  /* LOADING */
  const [loading, setLoading] = useState(false);

  /* LOCATION */
  const [latitude, setLatitude] = useState<number | null>(null);

  const [longitude, setLongitude] = useState<number | null>(null);

  /* POST DATA */
  const [caption, setCaption] = useState("");

  const [images, setImages] = useState<string[]>(imageUri ? [imageUri] : []);

  const [wasteType, setWasteType] = useState(itemData?.category || "plastic");

  const [quantity, setQuantity] = useState("");

  const unit = "kg";

  const [address, setAddress] = useState("");

  const [startDate, setStartDate] = useState("");

  const [endDate, setEndDate] = useState("");

  const [contactPhone, setContactPhone] = useState("");

  const [description, setDescription] = useState(itemData?.action || "");
  const title = itemData?.name ? `Cần thu gom ${itemData.name}` : "";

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
  }, []);

  useEffect(() => {
    void Promise.resolve().then(getCurrentLocation);
  }, [getCurrentLocation]);

  /* SUBMIT */
  const handleSubmit = async () => {
    try {
      if (!address) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập địa chỉ");

        return;
      }

      if (!contactPhone) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập số điện thoại");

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

        wasteType,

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

        {/* CAPTION */}
        <CaptionSection caption={caption} setCaption={setCaption} />

        {/* WASTE TYPE */}
        <WasteTypeSelector
          value={wasteType}
          onChange={setWasteType}
          detectedCategory={itemData?.category}
        />

        {/* QUANTITY */}
        <QuantitySection
          quantity={quantity}
          setQuantity={setQuantity}
          unit={unit}
        />

        {/* IMAGES */}
        <MultiImageSection images={images} setImages={setImages} />

        {/* LOCATION CARD */}
        <CurrentLocationCard address={address} onRefresh={getCurrentLocation} />

        {/* LOCATION INPUT */}
        <LocationSection
          address={address}
          setAddress={setAddress}
          onGetCurrentLocation={getCurrentLocation}
        />

        {/* DATE RANGE */}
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

        {/* DESCRIPTION */}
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
