import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import {
  createCollectorPaymentIntent,
  submitCollectorPayment,
  type CollectorBankDetails,
  type CollectorPayment,
} from "@/services/collector_subscription.service";
import { uploadImage } from "@/services/upload.service";

const formatMoney = (amount: number) => `${amount.toLocaleString("vi-VN")} VNĐ`;

export default function CollectorPaymentScreen() {
  const router = useRouter();
  const [payment, setPayment] = useState<CollectorPayment | null>(null);
  const [bank, setBank] = useState<CollectorBankDetails | null>(null);
  const [bankTransactionId, setBankTransactionId] = useState("");
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    createCollectorPaymentIntent()
      .then((intent) => {
        if (!active) return;
        setPayment(intent.payment);
        setBank(intent.bank);
      })
      .catch((intentError: unknown) => {
        if (active) {
          setError(
            intentError instanceof Error
              ? intentError.message
              : "Không thể tạo yêu cầu thanh toán.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chooseReceipt = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Cần quyền truy cập", "Vui lòng cho phép chọn ảnh biên lai.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled) setReceiptUri(result.assets[0]?.uri || null);
  };

  const sendConfirmation = async () => {
    if (!payment || submitting) return;
    setSubmitting(true);
    try {
      const receiptUrl = receiptUri ? await uploadImage(receiptUri) : undefined;
      await submitCollectorPayment(payment.id, {
        bankTransactionId: bankTransactionId.trim() || undefined,
        receiptUrl,
      });
      Alert.alert(
        "Đã gửi xác nhận",
        "Thanh toán đang chờ Admin xác nhận. Gói dịch vụ chưa được gia hạn.",
        [{ text: "OK", onPress: () => router.replace("/collector-subscription") }],
      );
    } catch (submitError: unknown) {
      Alert.alert(
        "Không gửi được xác nhận",
        submitError instanceof Error ? submitError.message : "Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </Pressable>
        <Text style={styles.headerTitle}>Thanh toán gói Collector</Text>
        <View style={styles.back} />
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#0A704F" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : payment && bank ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.summary}>
              <Text style={styles.packageName}>Gói Collector</Text>
              <Text style={styles.cycle}>Chu kỳ: 1 tháng</Text>
              <Text style={styles.amount}>{formatMoney(payment.amount)}</Text>
            </View>
            <View style={styles.bankCard}>
              <Text style={styles.sectionTitle}>Thông tin chuyển khoản</Text>
              <PaymentInfo label="Ngân hàng" value={bank.bankName} />
              {bank.bankCode ? (
                <PaymentInfo label="Mã ngân hàng" value={bank.bankCode} />
              ) : null}
              <PaymentInfo label="Số tài khoản" value={bank.accountNumber} />
              <PaymentInfo label="Chủ tài khoản" value={bank.accountHolder} />
              <PaymentInfo label="Nội dung chuyển khoản" value={payment.paymentCode} />
              {bank.bankQrUrl ? (
                <Image source={{ uri: bank.bankQrUrl }} style={styles.qr} />
              ) : null}
              <Text style={styles.transferNotice}>
                Vui lòng nhập chính xác nội dung chuyển khoản để Admin đối chiếu.
                Gói chỉ được gia hạn sau khi Admin xác nhận đã nhận tiền.
              </Text>
            </View>

            <Text style={styles.label}>Mã giao dịch ngân hàng (không bắt buộc)</Text>
            <TextInput
              value={bankTransactionId}
              onChangeText={setBankTransactionId}
              placeholder="Nhập mã giao dịch nếu có"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              maxLength={160}
            />

            <Text style={styles.label}>Ảnh biên lai (không bắt buộc)</Text>
            <Pressable style={styles.receiptPicker} onPress={() => void chooseReceipt()}>
              {receiptUri ? (
                <Image source={{ uri: receiptUri }} style={styles.receiptPreview} />
              ) : (
                <>
                  <Ionicons name="image-outline" size={22} color="#0A704F" />
                  <Text style={styles.receiptText}>Chọn ảnh biên lai</Text>
                </>
              )}
            </Pressable>
            <Pressable
              style={[styles.submitButton, submitting && styles.disabled]}
              onPress={() => void sendConfirmation()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>Gửi xác nhận thanh toán</Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : null}
    </SafeAreaView>
  );
}

function PaymentInfo({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.paymentInfo}>
      <Text style={styles.paymentLabel}>{label}</Text>
      <Text selectable style={styles.paymentValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F8F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  content: { padding: 18, paddingBottom: 36 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  error: { color: "#B91C1C", textAlign: "center", lineHeight: 20 },
  summary: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#0A704F",
    alignItems: "center",
  },
  packageName: { color: "#fff", fontWeight: "800", fontSize: 20 },
  cycle: { color: "#D1FAE5", marginTop: 6, fontSize: 13 },
  amount: { color: "#fff", marginTop: 12, fontWeight: "800", fontSize: 24 },
  bankCard: {
    marginTop: 16,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DCE8E0",
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 12 },
  paymentInfo: { marginBottom: 11 },
  paymentLabel: { fontSize: 12, color: "#64748B" },
  paymentValue: { marginTop: 3, fontSize: 14, fontWeight: "700", color: "#0F172A" },
  qr: { width: 210, height: 210, alignSelf: "center", marginTop: 12 },
  transferNotice: { color: "#475569", fontSize: 12, lineHeight: 18, marginTop: 10 },
  label: { marginTop: 18, marginBottom: 7, color: "#334155", fontSize: 13, fontWeight: "700" },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#0F172A",
    fontSize: 14,
  },
  receiptPicker: {
    minHeight: 100,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#94A3B8",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  receiptPreview: { width: "100%", height: 180, resizeMode: "contain" },
  receiptText: { color: "#0A704F", fontSize: 13, fontWeight: "700", marginTop: 6 },
  submitButton: {
    marginTop: 22,
    backgroundColor: "#0A704F",
    borderRadius: 14,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  disabled: { opacity: 0.6 },
});
