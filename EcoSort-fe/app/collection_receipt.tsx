import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { showAppDialog } from "@/components/ui/AppDialog";
import { COLLECTION } from "@/styles/collection.theme";
import { getCollectionReceipt } from "@/services/collection_post.service";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

type ReceiptLine = {
  id: number;
  materialName: string;
  unit: string;
  weight: number;
  unitPriceVnd: number;
  lineAmount: number;
};

type Receipt = {
  id: string;
  postId: string;
  completedAt: string;
  totalAmount: number;
  address?: string | null;
  collectorName: string;
  collectorPhone?: string | null;
  residentName: string;
  residentPhone?: string | null;
  lines: ReceiptLine[];
  photos: { id: number; imageUrl: string }[];
  isResident?: boolean;
  viewerCanRate?: boolean;
  rating?: { stars: number; comment?: string; createdAt?: string } | null;
};

const STAR_LABELS = ["", "Chưa tốt", "Tạm được", "Hài lòng", "Rất tốt", "Tuyệt vời"];
const PRAISE_LABELS = new Set([
  "Thân thiện",
  "Cẩn thận",
  "Đúng giờ",
  "Thái độ tốt",
  "Nhanh gọn",
  "Sạch sẽ",
]);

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

const UNIT_LABEL: Record<string, string> = {
  kg: "kg",
  ta: "tạ",
  tan: "tấn",
};

const money = (value: number) => `${Math.round(value).toLocaleString("vi-VN")}đ`;

const weightText = (value: number) =>
  Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 3 });

export default function CollectionReceiptScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    postId?: string | string[];
    collectorAvatar?: string | string[];
  }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;
  const collectorAvatar = Array.isArray(params.collectorAvatar)
    ? params.collectorAvatar[0]
    : params.collectorAvatar;
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!postId) {
        setLoading(false);
        setMissing(true);
        return;
      }
      let active = true;
      getCollectionReceipt(postId)
        .then((res) => {
          if (!active) return;
          setReceipt(res?.data || null);
          setMissing(!res?.data);
        })
        .catch((err: any) => {
          if (!active) return;
          if (err?.response?.status === 404) {
            setMissing(true);
            return;
          }
          showAppDialog(
            "Không tải được",
            err?.response?.data?.message || "Không tải được biên lai.",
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

  const photo = receipt?.photos?.[0]?.imageUrl || "";

  const shortCode = receipt ? String(receipt.id).slice(0, 8).toUpperCase() : "";
  const canConfirm = !!receipt?.isResident && !!receipt?.viewerCanRate;

  const call = (phone?: string | null) => {
    const value = String(phone || "").trim();
    if (!value) {
      showAppDialog("Không có số", "Số điện thoại chưa được lưu trên biên lai.");
      return;
    }
    Linking.openURL(`tel:${value}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Biên lai thu gom</Text>
        <View style={styles.iconBtn} />
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
        </View>
      ) : missing || !receipt ? (
        <View style={styles.center}>
          <Text style={styles.empty}>
            Đơn này hoàn tất trước khi biên lai được lưu, nên chưa có số cân và tổng tiền.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.paper}>
            <Image source={require("@/assets/images/logo-ecosort.jpg")} style={styles.logo} />
            <Text style={styles.brand}>Biên lai thu gom</Text>
            <Text style={styles.code}>Mã {shortCode}</Text>
            <Text style={styles.when}>
              {receipt.completedAt
                ? new Date(receipt.completedAt).toLocaleString("vi-VN")
                : ""}
            </Text>

            <View style={styles.dash} />
            <Party
              label="Người thu gom"
              name={receipt.collectorName}
              phone={receipt.collectorPhone}
              onCall={() => call(receipt.collectorPhone)}
            />
            <Party
              label="Người dân"
              name={receipt.residentName}
              phone={receipt.residentPhone}
              onCall={() => call(receipt.residentPhone)}
            />
            <Text style={styles.addressLabel}>Địa chỉ thu gom</Text>
            <Text style={styles.address}>{receipt.address || "—"}</Text>

            <View style={styles.dash} />
            {receipt.lines.length ? (
              <>
                {receipt.lines.map((line) => (
                  <View key={line.id} style={styles.line}>
                    <Text style={styles.lineName}>{line.materialName}</Text>
                    <Text style={styles.lineMeta}>
                      {weightText(line.weight)} {UNIT_LABEL[line.unit] || line.unit}
                      {"  ·  "}
                      {money(line.unitPriceVnd)}/kg
                    </Text>
                    <Text style={styles.lineAmount}>{money(line.lineAmount)}</Text>
                  </View>
                ))}
                <View style={styles.dash} />
                <View style={styles.totalRow}>
                  <View style={styles.totalLabelWrap}>
                    <Text style={styles.receivedHint}>Số tiền đã nhận sau giao dịch</Text>
                    <Text style={styles.totalLabel}>Tổng cộng</Text>
                  </View>
                  <Text style={styles.totalValue}>{money(receipt.totalAmount)}</Text>
                </View>
                <Text style={styles.pay}>Thanh toán: tiền mặt</Text>
              </>
            ) : (
              <Text style={styles.legacyNote}>
                Đơn này hoàn tất trước khi lưu bảng cân, nên không còn số ký và số tiền chi tiết.
                Bạn vẫn xác nhận và đánh giá người thu gom được.
              </Text>
            )}

            {!canConfirm ? (
              <>
                <View style={styles.dash} />
                <RatingBlock
                  isResident={!!receipt.isResident}
                  rating={receipt.rating}
                  onOpenDetail={() => setRatingOpen(true)}
                />
              </>
            ) : null}

            {photo ? (
              <Pressable onPress={() => setPhotoOpen(true)} style={styles.photoWrap}>
                <Image source={{ uri: photo }} style={styles.photo} />
                <Text style={styles.photoHint}>Ảnh minh chứng giao dịch · chạm để phóng to</Text>
              </Pressable>
            ) : null}

            <Text style={styles.footer}>Mã đơn {receipt.id}</Text>
          </View>
        </ScrollView>
      )}

      {canConfirm ? (
        <Pressable
          style={styles.confirmBtn}
          onPress={() =>
            router.push({
              pathname: "/collection_rate",
              params: {
                postId: String(postId),
                collectorName: receipt?.collectorName || "",
                collectorAvatar: collectorAvatar || "",
              },
            })
          }
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={styles.confirmText}>Xác nhận hoàn tất</Text>
        </Pressable>
      ) : null}

      <RatingDetailModal
        visible={ratingOpen && !!receipt?.rating?.stars}
        onClose={() => setRatingOpen(false)}
        collectorName={receipt?.collectorName || ""}
        collectorPhone={receipt?.collectorPhone}
        collectorAvatar={collectorAvatar}
        rating={receipt?.rating}
      />

      <Modal visible={photoOpen} transparent animationType="fade" onRequestClose={() => setPhotoOpen(false)}>
        <Pressable style={styles.photoModal} onPress={() => setPhotoOpen(false)}>
          {photo ? <Image source={{ uri: photo }} style={styles.photoLarge} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function RatingBlock({
  isResident,
  rating,
  onOpenDetail,
}: {
  isResident: boolean;
  rating?: { stars: number; comment?: string } | null;
  onOpenDetail: () => void;
}) {
  const shown = rating?.stars || 0;
  return (
    <View style={styles.rateBox}>
      <Text style={styles.rateTitle}>
        {isResident ? "Bạn đã đánh giá" : "Đánh giá của người dân"}
      </Text>
      {shown ? (
        <>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Ionicons
                key={value}
                name={value <= shown ? "star" : "star-outline"}
                size={28}
                color="#F59E0B"
              />
            ))}
          </View>
          <Pressable style={styles.detailLink} onPress={onOpenDetail} hitSlop={8}>
            <Text style={styles.detailLinkText}>Xem chi tiết đánh giá</Text>
            <Ionicons name="chevron-forward" size={16} color={COLLECTION.green} />
          </Pressable>
        </>
      ) : (
        <Text style={styles.rateHint}>Người dân chưa đánh giá đơn này.</Text>
      )}
    </View>
  );
}

function RatingDetailModal({
  visible,
  onClose,
  collectorName,
  collectorPhone,
  collectorAvatar,
  rating,
}: {
  visible: boolean;
  onClose: () => void;
  collectorName: string;
  collectorPhone?: string | null;
  collectorAvatar?: string;
  rating?: { stars: number; comment?: string; createdAt?: string } | null;
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const stars = rating?.stars || 0;

  useEffect(() => {
    if (visible) setAvatarFailed(false);
  }, [visible, collectorAvatar]);
  const { chips, body } = splitRatingNote(rating?.comment);
  const avatarUrl = collectorAvatar ? resolveAvatarDisplayUrl(collectorAvatar) : "";
  const when = rating?.createdAt ? new Date(rating.createdAt).toLocaleString("vi-VN") : "";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.detailBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailTitle}>Chi tiết đánh giá</Text>
            <Pressable onPress={onClose} hitSlop={8} style={styles.detailClose}>
              <Ionicons name="close" size={22} color="#64748B" />
            </Pressable>
          </View>

          <View style={styles.detailCollector}>
            {avatarUrl && !avatarFailed ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.detailAvatar}
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <View style={[styles.detailAvatar, styles.detailAvatarFallback]}>
                <Text style={styles.detailAvatarLetter}>{collectorName[0] || "C"}</Text>
              </View>
            )}
            <View style={styles.detailCollectorText}>
              <Text style={styles.detailRole}>Người thu gom</Text>
              <Text style={styles.detailName}>{collectorName || "—"}</Text>
              <Text style={styles.detailPhone}>{collectorPhone || "Chưa có số"}</Text>
            </View>
          </View>

          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Ionicons
                key={value}
                name={value <= stars ? "star" : "star-outline"}
                size={28}
                color="#F59E0B"
              />
            ))}
          </View>
          <Text style={styles.detailStarLabel}>{STAR_LABELS[stars] || ""}</Text>
          {when ? <Text style={styles.detailWhen}>{when}</Text> : null}

          <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
            {chips.length ? (
              <View style={styles.detailChips}>
                {chips.map((label) => (
                  <View key={label} style={styles.detailChip}>
                    <Text style={styles.detailChipText}>{label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Text style={styles.detailBody}>{body || "Không có lời nhắn."}</Text>
          </ScrollView>

          <Pressable style={styles.detailOk} onPress={onClose}>
            <Text style={styles.detailOkText}>Đóng</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Party({
  label,
  name,
  phone,
  onCall,
}: {
  label: string;
  name: string;
  phone?: string | null;
  onCall: () => void;
}) {
  return (
    <Pressable style={styles.party} onPress={onCall}>
      <View style={styles.partyText}>
        <Text style={styles.partyLabel}>{label}</Text>
        <Text style={styles.partyName}>{name || "—"}</Text>
      </View>
      <Text style={styles.phone}>{phone || "Chưa có số"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  empty: { color: COLLECTION.muted, textAlign: "center", lineHeight: 22, fontSize: 15 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  content: { padding: 16, paddingBottom: 36 },
  paper: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    alignItems: "stretch",
  },
  logo: { width: 72, height: 72, borderRadius: 16, alignSelf: "center" },
  brand: {
    marginTop: 10,
    textAlign: "center",
    color: "#4B783F",
    fontSize: 20,
    fontWeight: "800",
  },
  code: { marginTop: 4, textAlign: "center", color: COLLECTION.text, fontWeight: "800" },
  when: { marginTop: 2, textAlign: "center", color: COLLECTION.muted, fontSize: 13 },
  dash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D5DDD6",
    marginVertical: 14,
  },
  party: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 6,
  },
  partyText: { flex: 1 },
  partyLabel: { color: COLLECTION.muted, fontSize: 12 },
  partyName: { color: COLLECTION.text, fontWeight: "800", fontSize: 15 },
  phone: { color: COLLECTION.green, fontWeight: "800" },
  addressLabel: { marginTop: 8, color: COLLECTION.muted, fontSize: 12 },
  address: { color: COLLECTION.text, fontWeight: "700", lineHeight: 20 },
  line: { paddingVertical: 8, gap: 2 },
  lineName: { color: COLLECTION.text, fontWeight: "800" },
  lineMeta: { color: COLLECTION.muted, fontSize: 13 },
  lineAmount: { color: COLLECTION.greenDark, fontWeight: "800" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  totalLabelWrap: { flex: 1, paddingRight: 12, gap: 2 },
  receivedHint: { color: COLLECTION.green, fontSize: 11, fontWeight: "600", lineHeight: 15 },
  totalLabel: { color: COLLECTION.text, fontSize: 16, fontWeight: "800" },
  totalValue: { color: "#4B783F", fontSize: 20, fontWeight: "800" },
  pay: { marginTop: 6, color: COLLECTION.muted, fontWeight: "700" },
  legacyNote: { color: COLLECTION.muted, fontSize: 14, lineHeight: 21 },
  confirmBtn: {
    marginHorizontal: 16,
    marginBottom: 10,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: COLLECTION.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  confirmText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  rateBox: { gap: 8 },
  rateTitle: { color: COLLECTION.greenDark, fontWeight: "800", fontSize: 16 },
  rateHint: { color: COLLECTION.muted, fontSize: 13, lineHeight: 18 },
  starRow: { flexDirection: "row", gap: 8 },
  detailLink: { flexDirection: "row", alignItems: "center", gap: 2, alignSelf: "flex-start" },
  detailLinkText: { color: COLLECTION.green, fontSize: 14, fontWeight: "800" },
  detailBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  detailCard: {
    width: "100%",
    maxWidth: 380,
    maxHeight: "82%",
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 18,
  },
  detailHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  detailTitle: { flex: 1, fontSize: 18, fontWeight: "800", color: "#0F172A" },
  detailClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  detailCollector: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  detailAvatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#F8FAFC" },
  detailAvatarFallback: { alignItems: "center", justifyContent: "center", backgroundColor: "#E7F6EF" },
  detailAvatarLetter: { fontSize: 22, fontWeight: "800", color: COLLECTION.greenDark },
  detailCollectorText: { flex: 1 },
  detailRole: { color: COLLECTION.muted, fontSize: 12 },
  detailName: { color: COLLECTION.text, fontSize: 16, fontWeight: "800" },
  detailPhone: { marginTop: 2, color: COLLECTION.green, fontWeight: "700" },
  detailStarLabel: { marginTop: 8, color: "#0F172A", fontSize: 15, fontWeight: "800" },
  detailWhen: { marginTop: 2, color: COLLECTION.muted, fontSize: 12 },
  detailScroll: { marginTop: 12, maxHeight: 240 },
  detailChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  detailChip: { backgroundColor: "#E7F6EF", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  detailChipText: { color: COLLECTION.greenDark, fontWeight: "700", fontSize: 13 },
  detailBody: { color: COLLECTION.text, fontSize: 15, lineHeight: 22 },
  detailOk: {
    marginTop: 16,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  detailOkText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  rateComment: { color: COLLECTION.text, fontSize: 14, lineHeight: 20 },
  photoWrap: { marginTop: 16, gap: 6 },
  photo: { width: "100%", height: 180, borderRadius: 12, backgroundColor: "#F3F6F4" },
  photoHint: { color: COLLECTION.muted, fontSize: 12, textAlign: "center" },
  footer: { marginTop: 16, textAlign: "center", color: COLLECTION.muted, fontSize: 11 },
  photoModal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.88)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  photoLarge: { width: "100%", height: "80%" },
});
