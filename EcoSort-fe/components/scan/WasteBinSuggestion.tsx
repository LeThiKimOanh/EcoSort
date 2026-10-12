import React from "react";

import { View, Text, StyleSheet } from "react-native";

import { MaterialCommunityIcons } from "@expo/vector-icons";

const COLORS = {
  textDark: "#0F172A",

  textMuted: "#64748B",

  cardBg: "#FFFFFF",

  border: "#E2E8F0",

  primary: "#16A34A",
};

type Props = {
  category?: string;
};

const BIN_MAP: Record<
  string,
  {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;

    title: string;

    desc: string;

    bg: string;

    color: string;
  }[]
> = {
  plastic: [
    {
      icon: "bottle-soda",

      title: "Thùng tái chế nhựa",

      desc: "Dành cho chai nhựa, hộp nhựa và bao bì sạch",

      bg: "#DBEAFE",

      color: "#2563EB",
    },
  ],

  paper: [
    {
      icon: "file-document-outline",

      title: "Thùng giấy tái chế",

      desc: "Bỏ giấy, bìa carton, sách báo cũ",

      bg: "#FEF3C7",

      color: "#D97706",
    },
  ],

  glass: [
    {
      icon: "glass-fragile",

      title: "Thùng thủy tinh",

      desc: "Dành cho chai lọ và vật dụng thủy tinh",

      bg: "#DCFCE7",

      color: "#16A34A",
    },
  ],

  metal: [
    {
      icon: "cube-outline",

      title: "Thùng tái chế kim loại",

      desc: "Dành cho lon nhôm, lon kim loại, sắt, thép, đồng và inox",

      bg: "#E0F2FE",

      color: "#0284C7",
    },
  ],

  organic: [
    {
      icon: "leaf",

      title: "Thùng rác hữu cơ",

      desc: "Rác thực phẩm và chất thải phân hủy sinh học",

      bg: "#DCFCE7",

      color: "#15803D",
    },
  ],

  hazard: [
    {
      icon: "alert-circle-outline",

      title: "Thùng rác nguy hại",

      desc: "Pin, hóa chất và vật liệu độc hại",

      bg: "#FEE2E2",

      color: "#DC2626",
    },
  ],

  general: [
    {
      icon: "trash-can-outline",

      title: "Thùng rác thông thường",

      desc: "Dành cho rác không thể tái chế",

      bg: "#F1F5F9",

      color: "#475569",
    },
  ],
};

function getBinKey(category?: string) {
  if (!category) return "general";

  const c = category.toLowerCase();

  if (
    c.includes("plastic") ||
    c.includes("nhựa") ||
    c.includes("plastic bottle") ||
    c.includes("plastic bag") ||
    c.includes("plastic cup") ||
    c.includes("straw") ||
    c.includes("styrofoam")
  )
    return "plastic";

  if (
    c.includes("paper") ||
    c.includes("giấy") ||
    c.includes("cardboard") ||
    c.includes("carton") ||
    c.includes("paper cup") ||
    c.includes("newspaper") ||
    c.includes("magazine")
  )
    return "paper";

  if (
    c.includes("glass") ||
    c.includes("thủy tinh") ||
    c.includes("glass bottle") ||
    c.includes("bottle") ||
    c.includes("jar")
  )
    return "glass";

  if (
    c.includes("metal") ||
    c.includes("kim loại") ||
    c.includes("đồ kim loại") ||
    c.includes("aluminum") ||
    c.includes("aluminium") ||
    c.includes("nhôm") ||
    c.includes("drink can") ||
    c.includes("can") ||
    c.includes("lon") ||
    c.includes("lon nước") ||
    c.includes("lon kim loại") ||
    c.includes("lon nhôm") ||
    c.includes("tin") ||
    c.includes("tin can") ||
    c.includes("sắt") ||
    c.includes("iron") ||
    c.includes("steel") ||
    c.includes("thép") ||
    c.includes("inox") ||
    c.includes("copper") ||
    c.includes("đồng") ||
    c.includes("bronze") ||
    c.includes("scrap metal") ||
    c.includes("metal scrap")
  )
    return "metal";

  if (
    c.includes("organic") ||
    c.includes("food") ||
    c.includes("food waste") ||
    c.includes("hữu cơ") ||
    c.includes("thức ăn") ||
    c.includes("rác thực phẩm") ||
    c.includes("leaves") ||
    c.includes("lá cây")
  )
    return "organic";

  if (
    c.includes("hazard") ||
    c.includes("battery") ||
    c.includes("pin") ||
    c.includes("electronic waste") ||
    c.includes("rác điện tử") ||
    c.includes("bulb") ||
    c.includes("bóng đèn") ||
    c.includes("charger") ||
    c.includes("cable") ||
    c.includes("phone") ||
    c.includes("laptop")
  )
    return "hazard";

  return "general";
}

const CATEGORY_VI: Record<string, string> = {
  plastic: "Nhựa",

  paper: "Giấy",

  glass: "Thủy tinh",

  metal: "Kim loại",

  organic: "Hữu cơ",

  hazard: "Nguy hại",

  general: "Rác thường",
};

export default function WasteBinSuggestion({ category }: Props) {
  const key = getBinKey(category);

  const bins = BIN_MAP[key] || BIN_MAP.general;

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialCommunityIcons name="recycle" size={24} color="#16A34A" />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Gợi ý thùng rác phù hợp</Text>

          <Text style={styles.subtitle}>
            Danh mục phát hiện:{" "}
            <Text style={styles.category}>{CATEGORY_VI[key]}</Text>
          </Text>
        </View>
      </View>

      {/* BIN LIST */}
      <View style={styles.list}>
        {bins.map((item, index) => (
          <View
            key={index}
            style={[
              styles.item,
              {
                backgroundColor: item.bg,
              },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: "#FFFFFF",
                },
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={24}
                color={item.color}
              />
            </View>

            <View style={styles.content}>
              <Text style={styles.itemTitle}>{item.title}</Text>

              <Text style={styles.itemDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.cardBg,

    borderRadius: 30,

    padding: 24,

    borderWidth: 1,

    borderColor: "#ECFDF5",

    shadowColor: "#000",

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.04,

    shadowRadius: 12,

    elevation: 3,
  },

  header: {
    flexDirection: "row",

    alignItems: "center",

    marginBottom: 22,
  },

  headerIcon: {
    width: 52,

    height: 52,

    borderRadius: 18,

    backgroundColor: "#DCFCE7",

    alignItems: "center",

    justifyContent: "center",

    marginRight: 14,
  },

  title: {
    fontSize: 20,

    fontWeight: "800",

    color: COLORS.textDark,

    marginBottom: 4,

    letterSpacing: -0.4,
  },

  subtitle: {
    fontSize: 13,

    color: COLORS.textMuted,

    lineHeight: 20,
  },

  category: {
    fontWeight: "700",

    color: COLORS.primary,
  },

  list: {
    gap: 16,
  },

  item: {
    flexDirection: "row",

    alignItems: "center",

    padding: 18,

    borderRadius: 22,
  },

  iconWrap: {
    width: 54,

    height: 54,

    borderRadius: 18,

    alignItems: "center",

    justifyContent: "center",

    marginRight: 16,
  },

  content: {
    flex: 1,
  },

  itemTitle: {
    fontSize: 15,

    fontWeight: "800",

    color: COLORS.textDark,

    marginBottom: 4,
  },

  itemDesc: {
    fontSize: 13,

    color: COLORS.textMuted,

    lineHeight: 20,
  },
});
