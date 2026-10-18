import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const COLORS = {
  textDark: "#0F172A",
  textMuted: "#64748B",
  cardBg: "#FFFFFF",
  primary: "#15803D",
};

type BinInfo = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  desc: string;
  bg: string;
  color: string;
  colorName: string;
  accepted: string;
  prepare: string;
  caution: string;
};
type Props = { category?: string };

const BIN_MAP: Record<string, BinInfo> = {
  plastic: {
    icon: "bottle-soda",
    title: "Thùng tái chế nhựa",
    desc: "Dành cho chai nhựa, hộp nhựa và bao bì phù hợp để tái chế.",
    bg: "#E8F3FF",
    color: "#1674D1",
    colorName: "Xanh dương",
    accepted:
      "Chai nhựa, hộp nhựa và bao bì nhựa sạch theo quy định địa phương.",
    prepare: "Đổ hết chất lỏng, tráng sạch nếu cần và để ráo trước khi bỏ.",
    caution:
      "Không bỏ nhựa dính dầu mỡ, hóa chất hoặc vật liệu không được điểm thu gom chấp nhận.",
  },
  paper: {
    icon: "file-document-outline",
    title: "Thùng giấy tái chế",
    desc: "Dành cho giấy và bìa carton khô, sạch.",
    bg: "#FFF4D6",
    color: "#B77908",
    colorName: "Vàng",
    accepted: "Giấy viết, báo, tạp chí và bìa carton sạch, khô.",
    prepare: "Gấp gọn thùng carton; giữ giấy khô và tách khỏi thức ăn.",
    caution:
      "Tránh giấy ướt, giấy dính dầu mỡ hoặc giấy phủ nhựa nếu điểm thu gom không nhận.",
  },
  glass: {
    icon: "glass-fragile",
    title: "Thùng thủy tinh",
    desc: "Dành cho chai, lọ thủy tinh được điểm thu gom tiếp nhận.",
    bg: "#E2F8E9",
    color: "#16834A",
    colorName: "Xanh lá",
    accepted: "Chai và lọ thủy tinh rỗng, sạch.",
    prepare: "Đổ hết chất lỏng và xử lý cẩn thận để tránh vỡ.",
    caution:
      "Không bỏ kính cửa sổ, gương, bóng đèn hoặc thủy tinh chịu nhiệt nếu điểm thu gom không nhận.",
  },
  metal: {
    icon: "cube-outline",
    title: "Thùng tái chế kim loại",
    desc: "Dành cho lon và phế liệu kim loại được chấp nhận.",
    bg: "#E4F5FC",
    color: "#087EA4",
    colorName: "Xanh cyan",
    accepted: "Lon nhôm, lon kim loại và các loại kim loại có thể thu hồi.",
    prepare: "Đổ sạch bên trong; làm gọn vật liệu nếu an toàn.",
    caution: "Vật sắc nhọn hoặc kim loại dính hóa chất cần được xử lý riêng.",
  },
  organic: {
    icon: "leaf",
    title: "Thùng rác hữu cơ",
    desc: "Dành cho rác thực phẩm và vật liệu hữu cơ được chấp nhận.",
    bg: "#E7F6E8",
    color: "#328044",
    colorName: "Xanh lá",
    accepted: "Vỏ rau củ, trái cây và thức ăn thừa nếu hệ thống thu gom nhận.",
    prepare: "Để ráo nước và phân loại riêng theo hướng dẫn của nơi thu gom.",
    caution:
      "Không cho bao bì nhựa hoặc vật liệu không phân hủy vào thùng hữu cơ.",
  },
  hazard: {
    icon: "alert-circle-outline",
    title: "Điểm thu gom rác nguy hại",
    desc: "Pin, bóng đèn và rác điện tử cần được thu gom riêng.",
    bg: "#FDE8E8",
    color: "#C62828",
    colorName: "Đỏ",
    accepted:
      "Pin, thiết bị điện tử nhỏ hoặc vật liệu nguy hại tại điểm thu gom chuyên dụng.",
    prepare:
      "Giữ riêng, tránh làm vỡ hoặc rò rỉ; mang đến điểm thu gom phù hợp.",
    caution: "Không bỏ vào thùng rác sinh hoạt thông thường.",
  },
  general: {
    icon: "trash-can-outline",
    title: "Thùng rác thông thường",
    desc: "Dành cho rác không thể tái chế qua hệ thống đang có.",
    bg: "#F1F5F9",
    color: "#475569",
    colorName: "Xám",
    accepted: "Rác còn lại không thuộc nhóm tái chế, hữu cơ hoặc nguy hại.",
    prepare: "Đóng gói gọn gàng và tuân thủ hướng dẫn thu gom tại địa phương.",
    caution:
      "Kiểm tra lại trước khi bỏ: pin, hóa chất và rác điện tử cần được thu gom riêng.",
  },
};

function getBinKey(category?: string) {
  if (!category) return "general";
  const c = category.toLowerCase();
  if (
    [
      "hazard",
      "battery",
      "pin",
      "electronic waste",
      "rác điện tử",
      "bulb",
      "bóng đèn",
      "charger",
      "cable",
      "phone",
      "laptop",
    ].some((x) => c.includes(x))
  )
    return "hazard";
  if (["plastic", "nhựa", "straw", "styrofoam"].some((x) => c.includes(x)))
    return "plastic";
  if (
    ["paper", "giấy", "cardboard", "carton", "newspaper", "magazine"].some(
      (x) => c.includes(x),
    )
  )
    return "paper";
  if (["glass", "thủy tinh", "jar"].some((x) => c.includes(x))) return "glass";
  if (
    [
      "metal",
      "kim loại",
      "aluminum",
      "aluminium",
      "nhôm",
      "drink can",
      "can",
      "lon",
      "sắt",
      "iron",
      "steel",
      "thép",
      "inox",
      "copper",
      "đồng",
      "bronze",
      "scrap metal",
    ].some((x) => c.includes(x))
  )
    return "metal";
  if (
    [
      "organic",
      "food",
      "hữu cơ",
      "thức ăn",
      "rác thực phẩm",
      "leaves",
      "lá cây",
    ].some((x) => c.includes(x))
  )
    return "organic";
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
  const bin = BIN_MAP[key] ?? BIN_MAP.general;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialCommunityIcons
            name="recycle"
            size={25}
            color={COLORS.primary}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Thùng rác phù hợp</Text>
          <Text style={styles.subtitle}>
            Danh mục phát hiện:{" "}
            <Text style={styles.category}>{CATEGORY_VI[key]}</Text>
          </Text>
        </View>
      </View>

      <View style={styles.binCard}>
        <View style={[styles.binVisual, { backgroundColor: bin.bg }]}>
          <View style={[styles.colorSwatch, { backgroundColor: bin.color }]} />
          <MaterialCommunityIcons name={bin.icon} size={43} color={bin.color} />
          <Text style={styles.binColorText}>{bin.colorName}</Text>
        </View>
        <View style={styles.binContent}>
          <Text style={styles.binTitle}>{bin.title}</Text>
          <Text style={styles.binDesc}>{bin.desc}</Text>
          <View style={styles.colorRow}>
            <View style={[styles.colorDot, { backgroundColor: bin.color }]} />
            <Text style={styles.colorLabel}>Màu gợi ý: {bin.colorName}</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoBlock}>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons
            name="check-circle-outline"
            size={20}
            color="#16834A"
          />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Có thể bỏ vào</Text>
            <Text style={styles.infoText}>{bin.accepted}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons
            name="water-check-outline"
            size={20}
            color="#1674D1"
          />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Trước khi bỏ</Text>
            <Text style={styles.infoText}>{bin.prepare}</Text>
          </View>
        </View>
        <View style={styles.warningRow}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={20}
            color="#B77908"
          />
          <View style={styles.infoTextWrap}>
            <Text style={styles.warningTitle}>Lưu ý</Text>
            <Text style={styles.infoText}>{bin.caution}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.footerNote}>
        Màu thùng có thể khác nhau tùy địa phương hoặc đơn vị thu gom. Hãy ưu
        tiên nhãn hướng dẫn trên thùng thực tế.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5F3E9",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 17 },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerText: { flex: 1 },
  title: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  subtitle: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  category: { fontWeight: "800", color: COLORS.primary },
  binCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#F8FBF9",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E8F0EA",
  },
  binVisual: {
    width: 94,
    minHeight: 116,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  colorSwatch: { width: 42, height: 7, borderRadius: 5, marginBottom: 7 },
  binColorText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#334155",
    marginTop: 5,
  },
  binContent: { flex: 1 },
  binTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 5,
    lineHeight: 21,
  },
  binDesc: { fontSize: 12, lineHeight: 18, color: COLORS.textMuted },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
    gap: 6,
  },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  colorLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textDark,
    flexShrink: 1,
  },
  infoBlock: { marginTop: 14, gap: 10 },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#F8FBF9",
    borderRadius: 14,
    padding: 12,
  },
  infoTextWrap: { flex: 1 },
  infoTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 3,
  },
  infoText: { fontSize: 12, lineHeight: 18, color: "#526477" },
  warningRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFF8E5",
    borderRadius: 14,
    padding: 12,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#925F00",
    marginBottom: 3,
  },
  footerNote: {
    fontSize: 11,
    color: "#718096",
    lineHeight: 16,
    marginTop: 12,
    fontStyle: "italic",
  },
});
