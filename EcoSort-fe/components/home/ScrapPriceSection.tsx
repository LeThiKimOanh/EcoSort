import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  getScrapMaterialPrices,
  ScrapMaterialPrice,
} from "@/services/scrap_material.service";

const MATERIAL_NAME_VI: Record<string, string> = {
  "aluminum foil": "Giấy bạc nhôm",
  battery: "Pin",
  cardboard: "Bìa carton",
  carton: "Thùng carton",
  cigarette: "Thuốc lá",
  diaper: "Tã, bỉm",
  "drink can": "Lon nước giải khát",
  "electronic waste": "Rác thải điện tử",
  "food waste": "Rác thải thực phẩm",
  "glass bottle": "Chai thủy tinh",
  "metal cap": "Nắp kim loại",
  "mixed trash": "Rác hỗn hợp",
  paper: "Giấy",
  "paper cup": "Cốc giấy",
  "plastic bag": "Túi nhựa",
  "plastic bottle": "Chai nhựa",
  "plastic cup": "Cốc nhựa",
  "plastic wrapper": "Bao bì nhựa",
  straw: "Ống hút",

  // Tên nhóm vật liệu có thể xuất hiện trong danh mục tổng quát
  plastic: "Nhựa",
  plastics: "Nhựa",
  metal: "Kim loại",
  metals: "Kim loại",
  glass: "Thủy tinh",
  organic: "Rác hữu cơ",
  "organic waste": "Rác hữu cơ",
  hazardous: "Rác nguy hại",
  "hazardous waste": "Rác nguy hại",
  "e-waste": "Rác thải điện tử",
  textile: "Vải, quần áo",
  textiles: "Vải, quần áo",
  rubber: "Cao su",
  wood: "Gỗ",
  other: "Phế liệu khác",
  others: "Phế liệu khác",
  "general waste": "Rác thải thông thường",
  "stainless steel": "Thép không gỉ (inox)",
  aluminum: "Nhôm",
  aluminium: "Nhôm",
  copper: "Đồng",
  iron: "Sắt",
  steel: "Thép",
  "pet bottle": "Chai nhựa PET",
};

function getVietnameseMaterialName(name: string) {
  const normalized = name.trim().toLocaleLowerCase("en");
  return MATERIAL_NAME_VI[normalized] ?? name;
}

const COLORS = {
  green: "#078653",
  greenDark: "#075C3E",
  mint: "#EAF8F0",
  mintBorder: "#D4EFE0",
  text: "#18332B",
  muted: "#72827C",
  surface: "#FFFFFF",
  background: "#F4F8F5",
  border: "#E7EEEA",
  amber: "#A96B12",
  amberBg: "#FFF5E3",
  danger: "#B54747",
};

export default function ScrapPriceSection() {
  const [prices, setPrices] = useState<ScrapMaterialPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const data = await getScrapMaterialPrices();
      setPrices(data);
    } catch (requestError) {
      console.error("LOAD SCRAP PRICES ERROR:", requestError);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getScrapMaterialPrices()
      .then((data) => {
        if (active) setPrices(data);
      })
      .catch((requestError) => {
        console.error("LOAD SCRAP PRICES ERROR:", requestError);
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Preserve the current backend convention: price values are expressed in
  // thousands of VND (e.g. 5 -> 5.000đ).
  const formatPrice = (price: number | string | null) => {
    if (price == null || price === "") return null;
    const numericPrice = Number(price);
    return Number.isFinite(numericPrice)
      ? `${numericPrice.toLocaleString("vi-VN")}.000đ`
      : null;
  };

  const renderPriceRange = (item: ScrapMaterialPrice) => {
    const minPrice = formatPrice(item.min_price);
    const maxPrice = formatPrice(item.max_price);

    if (minPrice && maxPrice) return `${minPrice} – ${maxPrice}`;
    if (minPrice) return `Từ ${minPrice}`;
    if (maxPrice) return `Đến ${maxPrice}`;
    return null;
  };

  return (
    <View style={{ marginTop: 24, marginBottom: 8, paddingHorizontal: 16 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
          paddingHorizontal: 2,
        }}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 5,
            }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 9,
                backgroundColor: COLORS.mint,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 8,
              }}
            >
              <MaterialCommunityIcons
                name="scale-balance"
                size={17}
                color={COLORS.green}
              />
            </View>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 1,
                fontWeight: "800",
                color: COLORS.green,
              }}
            >
              GIÁ THAM KHẢO
            </Text>
          </View>
          <Text
            style={{
              color: COLORS.text,
              fontSize: 21,
              lineHeight: 27,
              fontWeight: "800",
            }}
          >
            Giá phế liệu hôm nay
          </Text>
          <Text
            style={{
              color: COLORS.muted,
              fontSize: 13,
              lineHeight: 19,
              marginTop: 4,
            }}
          >
            Tham khảo giá trước khi đăng bài thu gom
          </Text>
        </View>
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 15,
            backgroundColor: COLORS.mint,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons
            name="recycle"
            size={24}
            color={COLORS.green}
          />
        </View>
      </View>

      {loading ? (
        <View
          style={{
            minHeight: 132,
            borderRadius: 20,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.border,
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <ActivityIndicator color={COLORS.green} />
          <Text style={{ color: COLORS.muted, fontSize: 13, marginTop: 10 }}>
            Đang tải bảng giá...
          </Text>
        </View>
      ) : error ? (
        <View
          style={{
            borderRadius: 20,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.border,
            padding: 18,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              backgroundColor: "#FFF0F0",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={21}
              color={COLORS.danger}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: COLORS.text, fontWeight: "700", fontSize: 14 }}
            >
              Chưa tải được bảng giá
            </Text>
            <Text
              style={{
                color: COLORS.muted,
                fontSize: 12,
                lineHeight: 18,
                marginTop: 3,
              }}
            >
              Kiểm tra kết nối rồi thử tải lại.
            </Text>
          </View>
          <TouchableOpacity
            onPress={loadPrices}
            accessibilityRole="button"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 11,
              backgroundColor: COLORS.mint,
            }}
          >
            <Text
              style={{
                color: COLORS.greenDark,
                fontSize: 12,
                fontWeight: "800",
              }}
            >
              Thử lại
            </Text>
          </TouchableOpacity>
        </View>
      ) : prices.length === 0 ? (
        <View
          style={{
            borderRadius: 20,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.border,
            alignItems: "center",
            padding: 22,
          }}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: COLORS.background,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <MaterialCommunityIcons
              name="tag-outline"
              size={25}
              color={COLORS.muted}
            />
          </View>
          <Text style={{ color: COLORS.text, fontSize: 14, fontWeight: "700" }}>
            Chưa có giá phế liệu
          </Text>
          <Text
            style={{
              color: COLORS.muted,
              fontSize: 12,
              lineHeight: 18,
              textAlign: "center",
              marginTop: 5,
            }}
          >
            Giá sẽ hiển thị tại đây khi được cập nhật.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 4, paddingBottom: 4 }}
          >
            {prices.map((item, index) => {
              const priceRange = renderPriceRange(item);
              const hasPrice = Boolean(priceRange);
              const iconNames: Array<
                keyof typeof MaterialCommunityIcons.glyphMap
              > = [
                "bottle-soda-outline",
                "newspaper-variant-outline",
                "recycle",
                "glass-fragile",
              ];
              const iconName = iconNames[index % iconNames.length];

              return (
                <View
                  key={item.id}
                  style={{
                    width: 206,
                    minHeight: 174,
                    marginRight: 12,
                    padding: 15,
                    borderRadius: 20,
                    backgroundColor: COLORS.surface,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      position: "absolute",
                      width: 92,
                      height: 92,
                      borderRadius: 46,
                      backgroundColor: COLORS.background,
                      top: -36,
                      right: -28,
                    }}
                  />
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        backgroundColor: COLORS.mint,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <MaterialCommunityIcons
                        name={iconName}
                        size={23}
                        color={COLORS.green}
                      />
                    </View>
                    <View
                      style={{
                        borderRadius: 20,
                        backgroundColor: hasPrice
                          ? COLORS.mint
                          : COLORS.amberBg,
                        paddingHorizontal: 8,
                        paddingVertical: 5,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color: hasPrice ? COLORS.greenDark : COLORS.amber,
                        }}
                      >
                        {hasPrice ? "Có giá" : "Chưa cập nhật"}
                      </Text>
                    </View>
                  </View>

                  <Text
                    numberOfLines={2}
                    style={{
                      color: COLORS.text,
                      fontSize: 15,
                      fontWeight: "800",
                      lineHeight: 20,
                      marginTop: 13,
                      minHeight: 38,
                    }}
                  >
                    {getVietnameseMaterialName(item.name)}
                  </Text>

                  {hasPrice ? (
                    <>
                      <Text
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        style={{
                          color: COLORS.greenDark,
                          fontSize: 17,
                          fontWeight: "800",
                          lineHeight: 23,
                          marginTop: 7,
                        }}
                      >
                        {priceRange}
                      </Text>
                      <Text
                        style={{
                          color: COLORS.muted,
                          fontSize: 12,
                          marginTop: 3,
                        }}
                      >
                        / {item.unit || "đơn vị"}
                      </Text>
                    </>
                  ) : (
                    <Text
                      style={{
                        color: COLORS.muted,
                        fontSize: 13,
                        lineHeight: 19,
                        marginTop: 8,
                      }}
                    >
                      Liên hệ để biết giá
                    </Text>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              marginTop: 10,
              paddingHorizontal: 3,
            }}
          >
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={COLORS.muted}
              style={{ marginRight: 6, marginTop: 1 }}
            />
            <Text
              style={{
                flex: 1,
                color: COLORS.muted,
                fontSize: 11,
                lineHeight: 16,
              }}
            >
              Giá chỉ mang tính tham khảo và có thể thay đổi theo chất lượng, số
              lượng và khu vực thu gom.
            </Text>
          </View>
        </>
      )}
    </View>
  );
}
