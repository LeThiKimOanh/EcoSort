import React from "react";
import { View, Text, StyleSheet } from "react-native";

const COLORS = {
  textDark: "#1A2E35",
  textMuted: "#6B807A",
  cardBg: "#FFFFFF",
};

type Props = {
  category?: string; // 👈 nhận từ scan result
};

const BIN_MAP: Record<
  string,
  { color: string; title: string; desc: string; bg: string }[]
> = {
  plastic: [
    {
      color: "🔵",
      title: "Tái chế nhựa (Plastic)",
      desc: "Chai nhựa, hộp nhựa sạch",
      bg: "#E6F4FF",
    },
  ],
  paper: [
    {
      color: "🟡",
      title: "Tái chế giấy (Paper)",
      desc: "Giấy, carton, báo",
      bg: "#FFF8D6",
    },
  ],
  glass: [
    {
      color: "⚪",
      title: "Tái chế thủy tinh (Glass)",
      desc: "Chai lọ thủy tinh",
      bg: "#F2F2F2",
    },
  ],
  organic: [
    {
      color: "🟢",
      title: "Rác hữu cơ (Organic)",
      desc: "Thức ăn, rác phân hủy sinh học",
      bg: "#E9F7EF",
    },
  ],
  hazard: [
    {
      color: "🔴",
      title: "Rác nguy hại (Hazard)",
      desc: "Pin, hóa chất, vật độc hại",
      bg: "#FFE6E6",
    },
  ],
  general: [
    {
      color: "⚫",
      title: "Rác thường (General)",
      desc: "Không tái chế được",
      bg: "#F5F5F5",
    },
  ],
};

// 🔥 map category từ AI/DB về bin key
function getBinKey(category?: string) {
  if (!category) return "general";

  const c = category.toLowerCase();

  if (c.includes("plastic") || c.includes("nhựa")) return "plastic";
  if (c.includes("paper") || c.includes("giấy")) return "paper";
  if (c.includes("glass") || c.includes("thủy tinh")) return "glass";
  if (c.includes("organic") || c.includes("food")) return "organic";
  if (c.includes("hazard") || c.includes("battery") || c.includes("pin"))
    return "hazard";

  return "general";
}

export default function WasteBinSuggestion({ category }: Props) {
  const key = getBinKey(category);
  const bins = BIN_MAP[key] || BIN_MAP.general;

  return (
    <View style={styles.binCard}>
      <Text style={styles.title}>🗑️ Gợi ý thùng rác phù hợp</Text>
      <Text style={styles.subtitle}>
        Thuộc danh mục:{" "}
        <Text style={{ fontWeight: "700" }}>{category?.toUpperCase()}</Text>
      </Text>

      <View style={styles.list}>
        {bins.map((item, index) => (
          <View key={index} style={[styles.item, { backgroundColor: item.bg }]}>
            <Text style={styles.icon}>{item.color}</Text>
            <View>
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
  binCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 15,
    elevation: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  list: {
    gap: 12,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
  },
  icon: {
    fontSize: 22,
    marginRight: 12,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  itemDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
