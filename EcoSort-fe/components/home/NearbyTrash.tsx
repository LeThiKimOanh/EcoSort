import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useProfileContext } from "@/contexts/profile-context";
import styles from "@/styles/home.styles";

type Props = {
  bins?: any[];
  locationMessage?: string | null;
  errorMessage?: string | null;
  mode?: "latest" | "nearby";
  categories?: {
    items?: {
      name?: string | null;
      name_vi?: string | null;
      display_name?: string | null;
    }[];
  }[];
};

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("vi")
    .trim();

function getMaterialNameVi(item: any, categories: Props["categories"] = []) {
  const providedName = [
    item?.waste_item?.name_vi,
    item?.item?.name_vi,
    item?.waste_item_name_vi,
    item?.item_name_vi,
  ].find((name) => typeof name === "string" && name.trim());
  if (providedName) return providedName.trim();

  const wasteType = String(item?.waste_type || "").trim();
  const itemNameFromTitle = String(item?.title || "")
    .replace(/^cần thu gom\s*/i, "")
    .trim();
  const material = categories
    ?.flatMap((category) => category.items || [])
    .find(
      (wasteItem) =>
        [wasteItem.name, wasteItem.name_vi, wasteItem.display_name].some(
          (name) =>
            normalizeText(name) === normalizeText(wasteType) ||
            normalizeText(name) === normalizeText(itemNameFromTitle),
        ),
    );

  return (
    material?.name_vi?.trim() ||
    material?.display_name?.trim() ||
    wasteType
  );
}

export default function NearbyTrash({
  bins = [],
  locationMessage,
  errorMessage,
  mode = "nearby",
  categories = [],
}: Props) {
  const router = useRouter();
  const { profile } = useProfileContext();

  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";
  const isLatest = mode === "latest";

  const seeAll = () =>
    router.push(
      isApprovedCollector && !isLatest
        ? "/collector_nearby"
        : "/(tabs)/collection_post",
    );

  const openPost = (id: string | number) =>
    router.push({
      pathname: "/collection_post_detail",
      params: { id: String(id) },
    });

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeadingRow}>
        <View style={styles.sectionHeadingText}>
          <Text style={styles.sectionEyebrow}>KẾT NỐI CỘNG ĐỒNG</Text>
          <Text style={styles.sectionTitle}>
            {isLatest ? "Bài đăng mới nhất" : "Bài đăng thu gom gần bạn"}
          </Text>
          <Text style={styles.sectionSubtitle}>
            {isLatest
              ? "Những bài đăng thu gom vừa được chia sẻ"
              : "Các yêu cầu thu gom trong khu vực"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={seeAll}
          style={styles.textLink}
          activeOpacity={0.8}
        >
          <Text style={styles.textLinkLabel}>Xem tất cả</Text>
          <Ionicons name="chevron-forward" size={15} color="#34724A" />
        </TouchableOpacity>
      </View>

      {bins.length === 0 ? (
        <View style={styles.sectionEmptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="location-outline" size={25} color="#71956D" />
          </View>
          <Text style={styles.emptyTitle}>
            {errorMessage
              ? "Không thể tải bài đăng mới nhất"
              : locationMessage
              ? "Chưa có dữ liệu vị trí"
              : isLatest
                ? "Chưa có bài đăng mới nhất"
                : "Chưa có bài đăng gần bạn"}
          </Text>
          <Text style={styles.emptyDescription}>
            {errorMessage ||
              locationMessage ||
              (isLatest
                ? "Các bài đăng thu gom mới sẽ xuất hiện tại đây."
                : "Khi có yêu cầu thu gom phù hợp, bài đăng sẽ xuất hiện tại đây.")}
          </Text>
          {locationMessage ? (
            <TouchableOpacity
              style={styles.retryLocationButton}
              onPress={seeAll}
              activeOpacity={0.85}
            >
              <Text style={styles.retryLocationText}>Xem tất cả bài đăng</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={localStyles.horizontalList}
          >
            {bins.slice(0, 4).map((item) => {
              const image = item.images?.[0] || item.image_url;
              const materialName = getMaterialNameVi(item, categories);

              return (
                <View key={String(item.id)} style={localStyles.card}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => openPost(item.id)}
                  >
                    <View style={localStyles.imageWrap}>
                      {image ? (
                        <Image
                          source={{ uri: image }}
                          style={localStyles.image}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={localStyles.imagePlaceholder}>
                          <MaterialCommunityIcons
                            name="recycle"
                            size={38}
                            color="#71956D"
                          />
                        </View>
                      )}

                      {materialName ? (
                        <View style={localStyles.typeBadge}>
                          <Text
                            style={localStyles.typeBadgeText}
                            numberOfLines={1}
                          >
                            {materialName}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={localStyles.cardContent}>
                      <Text style={localStyles.cardTitle} numberOfLines={2}>
                        {item.title || "Yêu cầu thu gom"}
                      </Text>

                      {item.address ? (
                        <View style={localStyles.metaRow}>
                          <Ionicons
                            name="location-outline"
                            size={14}
                            color="#71816E"
                          />
                          <Text style={localStyles.metaText} numberOfLines={1}>
                            {item.address}
                          </Text>
                        </View>
                      ) : null}

                      {item.distance != null ? (
                        <View style={localStyles.metaRow}>
                          <Ionicons
                            name="navigate-outline"
                            size={14}
                            color="#71816E"
                          />
                          <Text style={localStyles.metaText}>
                            {Number(item.distance).toFixed(1)} km
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      localStyles.actionButton,
                      !isApprovedCollector && localStyles.detailsButton,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => openPost(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isApprovedCollector
                        ? "Mở yêu cầu để nhận thu gom"
                        : "Xem chi tiết yêu cầu thu gom"
                    }
                  >
                    {isApprovedCollector ? (
                      <MaterialCommunityIcons
                        name="truck-outline"
                        size={19}
                        color="#FFFFFF"
                      />
                    ) : (
                      <Ionicons name="eye-outline" size={17} color="#28583D" />
                    )}
                    <Text
                      style={[
                        localStyles.actionButtonText,
                        !isApprovedCollector && localStyles.detailsButtonText,
                      ]}
                    >
                      {isApprovedCollector ? "Nhận thu gom" : "Xem chi tiết"}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>

          {bins.length > 4 ? (
            <TouchableOpacity
              style={localStyles.moreButton}
              onPress={seeAll}
              activeOpacity={0.8}
            >
              <Text style={localStyles.moreButtonText}>
                Xem thêm bài đăng ({bins.length - 4})
              </Text>
              <Ionicons name="arrow-forward" size={15} color="#28583D" />
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
}

const localStyles = StyleSheet.create({
  horizontalList: {
    paddingRight: 20,
    paddingBottom: 6,
    gap: 13,
  },
  card: {
    width: 258,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E6E8DE",
  },
  imageWrap: {
    height: 132,
    backgroundColor: "#E7EEDF",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E7EEDF",
  },
  typeBadge: {
    position: "absolute",
    left: 10,
    top: 10,
    maxWidth: "85%",
    backgroundColor: "rgba(40,88,61,0.94)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  typeBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  cardContent: {
    paddingHorizontal: 13,
    paddingTop: 12,
    paddingBottom: 10,
    minHeight: 104,
  },
  cardTitle: {
    color: "#243329",
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
    minHeight: 38,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  metaText: {
    color: "#778174",
    fontSize: 11,
    flex: 1,
  },
  actionButton: {
    minHeight: 42,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 13,
    backgroundColor: "#28583D",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  detailsButton: {
    backgroundColor: "#E7EEDF",
  },
  detailsButtonText: {
    color: "#28583D",
  },
  moreButton: {
    marginTop: 12,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "#E7EEDF",
  },
  moreButtonText: {
    color: "#28583D",
    fontSize: 12,
    fontWeight: "800",
  },
});
