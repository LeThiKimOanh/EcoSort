import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { SafeAreaView } from "react-native-safe-area-context";

import { showAppDialog } from "@/components/ui/AppDialog";
import {
  getCollectionPostById,
  getCollectionReceipt,
} from "@/services/collection_post.service";
import { COLLECTION } from "@/styles/collection.theme";

const STAR_LABELS = ["", "Chưa tốt", "Tạm được", "Hài lòng", "Rất tốt", "Tuyệt vời"];
const PRAISE_LABELS = new Set([
  "Thân thiện",
  "Cẩn thận",
  "Đúng giờ",
  "Thái độ tốt",
  "Nhanh gọn",
  "Sạch sẽ",
]);
const UNIT_LABEL: Record<string, string> = {
  kg: "kg",
  ta: "tạ",
  tan: "tấn",
};

type OrderLine = {
  id: number;
  materialName: string;
  unit: string;
  weight: number;
  lineAmount: number;
};

type ReceivedRating = {
  code: string;
  title: string;
  stars: number;
  comment: string;
  ratedAt: string;
  completedAt: string;
  residentName: string;
  residentPhone: string;
  address: string;
  lines: OrderLine[];
  totalAmount: number;
};

function splitRatingNote(comment?: string) {
  const text = String(comment || "").trim();
  if (!text) return { chips: [] as string[], body: "" };
  const [first, ...rest] = text.split("\n");
  const chips = first
    .split(" · ")
    .map((item) => item.trim())
    .filter(Boolean);
  if (chips.length && chips.every((item) => PRAISE_LABELS.has(item))) {
    return { chips, body: rest.join("\n").trim() };
  }
  return { chips: [] as string[], body: text };
}

const money = (value: number) => `${Math.round(value).toLocaleString("vi-VN")}đ`;
const weightText = (value: number) =>
  Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 3 });
const whenText = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN");
};

export default function CollectionRatingReceivedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState<ReceivedRating | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!postId) {
        setLoading(false);
        setRating(null);
        return;
      }
      let active = true;
      Promise.all([
        getCollectionReceipt(postId),
        getCollectionPostById(postId).catch(() => null),
      ])
        .then(([res, post]) => {
          if (!active) return;
          const data = res?.data;
          const stars = Number(data?.rating?.stars || 0);
          if (!data || !stars) {
            setRating(null);
            return;
          }
          const postRow = post as { title?: string } | null;
          setRating({
            code: String(data.id || "").replace(/-/g, "").slice(0, 8).toUpperCase(),
            title: String(postRow?.title || "").trim(),
            stars,
            comment: String(data.rating?.comment || ""),
            ratedAt: String(data.rating?.createdAt || ""),
            completedAt: String(data.completedAt || ""),
            residentName: String(data.residentName || "Người dân"),
            residentPhone: String(data.residentPhone || ""),
            address: String(data.address || ""),
            totalAmount: Number(data.totalAmount || 0),
            lines: Array.isArray(data.lines)
              ? data.lines.map((line: OrderLine) => ({
                  id: Number(line.id),
                  materialName: String(line.materialName || ""),
                  unit: String(line.unit || ""),
                  weight: Number(line.weight || 0),
                  lineAmount: Number(line.lineAmount || 0),
                }))
              : [],
          });
        })
        .catch((err: any) => {
          if (!active) return;
          setRating(null);
          showAppDialog(
            "Không tải được",
            err?.response?.data?.message || "Không tải được đánh giá.",
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [postId]),
  );

  const { chips, body } = splitRatingNote(rating?.comment);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Đánh giá của người dân</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
        </View>
      ) : !rating ? (
        <View style={styles.center}>
          <Text style={styles.empty}>Chưa có đánh giá cho đơn này.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.paper}>
            <View style={styles.brandRow}>
              <Image source={require("@/assets/images/logo-ecosort.jpg")} style={styles.logo} />
              <View style={styles.brandCopy}>
                <Text style={styles.brand}>EcoSort</Text>
                <Text style={styles.brandSub}>Thu gom xanh</Text>
              </View>
            </View>
            <Text style={styles.sheetTitle}>Phiếu đánh giá dịch vụ</Text>
            {rating.code ? <Text style={styles.code}>Mã đơn {rating.code}</Text> : null}
            {rating.title ? <Text style={styles.orderTitle}>{rating.title}</Text> : null}

            <View style={styles.dash} />
            <Text style={styles.section}>Đơn hàng</Text>
            <Info label="Người dân" value={rating.residentName} />
            <Info label="Số điện thoại" value={rating.residentPhone || "Chưa có số"} />
            <Info label="Địa chỉ" value={rating.address || "—"} />
            <Info label="Hoàn tất" value={whenText(rating.completedAt) || "—"} />

            {rating.lines.length ? (
              <View style={styles.lines}>
                {rating.lines.map((line) => (
                  <View key={line.id} style={styles.line}>
                    <Text style={styles.lineName}>{line.materialName}</Text>
                    <Text style={styles.lineMeta}>
                      {weightText(line.weight)} {UNIT_LABEL[line.unit] || line.unit}
                      {"  ·  "}
                      {money(line.lineAmount)}
                    </Text>
                  </View>
                ))}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Tổng cộng</Text>
                  <Text style={styles.totalValue}>{money(rating.totalAmount)}</Text>
                </View>
                <Text style={styles.pay}>Thanh toán: tiền mặt</Text>
              </View>
            ) : (
              <Text style={styles.legacy}>
                Đơn hoàn tất trước khi lưu bảng cân, nên không còn số ký và số tiền chi tiết.
              </Text>
            )}

            <View style={styles.dash} />
            <Text style={styles.section}>Đánh giá</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Ionicons
                  key={value}
                  name={value <= rating.stars ? "star" : "star-outline"}
                  size={32}
                  color="#F5B400"
                />
              ))}
            </View>
            <Text style={styles.score}>
              {rating.stars.toFixed(1).replace(".", ",")} · {STAR_LABELS[rating.stars]}
            </Text>
            {whenText(rating.ratedAt) ? (
              <Text style={styles.when}>Gửi lúc {whenText(rating.ratedAt)}</Text>
            ) : null}
            {chips.length ? (
              <View style={styles.chips}>
                {chips.map((label) => (
                  <View key={label} style={styles.chip}>
                    <Text style={styles.chipText}>{label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Text style={styles.body}>{body || "Không có lời nhắn."}</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  empty: { color: COLLECTION.muted, textAlign: "center", fontSize: 15, lineHeight: 22 },
  content: { padding: 16, paddingBottom: 32 },
  paper: {
    backgroundColor: "#fff",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 18,
    ...COLLECTION.shadow,
  },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  logo: { width: 58, height: 58, borderRadius: 16 },
  brandCopy: { justifyContent: "center" },
  brand: { color: "#4B783F", fontSize: 22, fontWeight: "800" },
  brandSub: { color: COLLECTION.muted, fontSize: 13, fontWeight: "700" },
  sheetTitle: {
    marginTop: 14,
    textAlign: "center",
    color: COLLECTION.greenDark,
    fontSize: 16,
    fontWeight: "800",
  },
  code: { marginTop: 4, textAlign: "center", color: COLLECTION.text, fontWeight: "800" },
  orderTitle: {
    marginTop: 4,
    textAlign: "center",
    color: COLLECTION.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  dash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D5DDD6",
    marginVertical: 14,
  },
  section: { color: COLLECTION.greenDark, fontSize: 15, fontWeight: "800", marginBottom: 8 },
  info: { paddingVertical: 5 },
  infoLabel: { color: COLLECTION.muted, fontSize: 12 },
  infoValue: { color: COLLECTION.text, fontSize: 15, fontWeight: "700", lineHeight: 21 },
  lines: { marginTop: 8, gap: 8 },
  line: { paddingVertical: 4 },
  lineName: { color: COLLECTION.text, fontWeight: "800" },
  lineMeta: { color: COLLECTION.muted, fontSize: 13, marginTop: 2 },
  totalRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { color: COLLECTION.text, fontSize: 15, fontWeight: "800" },
  totalValue: { color: "#4B783F", fontSize: 18, fontWeight: "800" },
  pay: { color: COLLECTION.muted, fontWeight: "700", fontSize: 13 },
  legacy: { marginTop: 8, color: COLLECTION.muted, fontSize: 13, lineHeight: 19 },
  stars: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 4 },
  score: { marginTop: 8, textAlign: "center", color: "#0F172A", fontSize: 16, fontWeight: "800" },
  when: { marginTop: 4, textAlign: "center", color: COLLECTION.muted, fontSize: 12 },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
  },
  chip: {
    backgroundColor: "#E7F6EF",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { color: COLLECTION.greenDark, fontWeight: "700", fontSize: 13 },
  body: {
    marginTop: 14,
    color: COLLECTION.text,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
});
