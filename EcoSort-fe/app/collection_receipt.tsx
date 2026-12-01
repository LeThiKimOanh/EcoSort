import { useEffect, useState } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { showAppDialog } from "@/components/ui/AppDialog";
import { COLLECTION } from "@/styles/collection.theme";
import { getCollectionReceipt } from "@/services/collection_post.service";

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
};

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
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);

  useEffect(() => {
    if (!postId) {
      setLoading(false);
      setMissing(true);
      return;
    }
    let active = true;
    getCollectionReceipt(postId)
      .then((res) => {
        if (active) setReceipt(res?.data || null);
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
  }, [postId]);

  const photo = receipt?.photos?.[0]?.imageUrl || "";
  const shortCode = receipt ? String(receipt.id).slice(0, 8).toUpperCase() : "";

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

      <Modal visible={photoOpen} transparent animationType="fade" onRequestClose={() => setPhotoOpen(false)}>
        <Pressable style={styles.photoModal} onPress={() => setPhotoOpen(false)}>
          {photo ? <Image source={{ uri: photo }} style={styles.photoLarge} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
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
