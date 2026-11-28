import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Modal,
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

import { useSuccessToast } from "@/components/ui/SuccessToast";
import { useProfileContext } from "@/contexts/profile-context";
import { COLLECTION } from "@/styles/collection.theme";
import {
  requestEmailChange,
  requestPhoneChange,
} from "@/services/profile.service";
import { getToken } from "@/utils/storage";
import axios from "axios";

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === "object" && "message" in data) {
      const m = (data as { message?: string }).message;
      if (typeof m === "string" && m.trim()) return m;
    }
    if (typeof data === "string" && data.trim()) return data;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { showSuccessToast } = useSuccessToast();
  const { profile, saveProfile, verifyContact, isLoading } = useProfileContext();
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [dob, setDob] = useState(profile.dateOfBirth);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [district, setDistrict] = useState(profile.district);

  const baseline = useRef({
    email: profile.email,
    phone: profile.phone,
  });

  /** Giữ SĐT mới khi đổi email+SĐT cùng lúc — tránh useEffect ghi đè phone sau khi email xác nhận xong. */
  const pendingNewPhoneRef = useRef<string | null>(null);

  const [otpModal, setOtpModal] = useState<{
    open: boolean;
    kind: "email" | "phone" | null;
  }>({ open: false, kind: null });
  const [otp, setOtp] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);

  useEffect(() => {
    setName(profile.fullName);
    setEmail(profile.email);
    setDob(profile.dateOfBirth);
    if (pendingNewPhoneRef.current === null) {
      setPhone(profile.phone);
    }
    setAddress(profile.address);
    setDistrict(profile.district);
    baseline.current = { email: profile.email, phone: profile.phone };
  }, [profile]);

  const goBack = () => {
    pendingNewPhoneRef.current = null;
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/profile");
  };

  const closeOtpModal = () => {
    if (otpModal.kind === "phone" && pendingNewPhoneRef.current !== null) {
      pendingNewPhoneRef.current = null;
      setPhone(profile.phone);
    }
    setOtpModal({ open: false, kind: null });
    setOtp("");
  };

  const runContactChange = useCallback(
    async (kind: "email" | "phone") => {
      setOtpBusy(true);
      try {
        if (kind === "email") {
          await requestEmailChange(email.trim());
          Alert.alert(
            "Đã gửi OTP",
            "Kiểm tra hộp thư email mới và nhập mã bên dưới."
          );
        } else {
          const nextPhone = (
            pendingNewPhoneRef.current ?? phone
          ).trim();
          await requestPhoneChange(nextPhone);
          Alert.alert(
            "Đã gửi mã",
            "Mã xác nhận đã được gửi (email đăng ký hoặc SMS khi được cấu hình)."
          );
        }
        setOtpModal({ open: true, kind });
        setOtp("");
      } catch (e: unknown) {
        Alert.alert(
          "Lỗi",
          getApiErrorMessage(e, "Không thể gửi mã xác nhận. Kiểm tra kết nối tới máy chủ.")
        );
      } finally {
        setOtpBusy(false);
      }
    },
    [email, phone]
  );

  const onSaveProfile = async () => {
    const token = await getToken();
    const emailChanged = email.trim() !== baseline.current.email;
    const phoneChanged = phone.trim() !== baseline.current.phone;

    const changedLabels: string[] = [];
    if (name.trim() !== (profile.fullName || "").trim()) {
      changedLabels.push("họ tên");
    }
    if (dob.trim() !== (profile.dateOfBirth || "").trim()) {
      changedLabels.push("ngày sinh");
    }
    if (district.trim() !== (profile.district || "").trim()) {
      changedLabels.push("quận/huyện");
    }
    if (address.trim() !== (profile.address || "").trim()) {
      changedLabels.push("địa chỉ");
    }

    try {
      await saveProfile({
        fullName: name.trim(),
        dateOfBirth: dob.trim(),
        district: district.trim(),
        address: address.trim(),
      });

      if (!token) {
        if (emailChanged) setEmail(baseline.current.email);
        if (phoneChanged) setPhone(baseline.current.phone);
        if (changedLabels.length > 0) {
          showSuccessToast(`Đã cập nhật ${changedLabels.join(", ")}.`);
        }
        goBack();
        return;
      }

      if (emailChanged && phoneChanged) {
        pendingNewPhoneRef.current = phone.trim();
        Alert.alert(
          "Đổi email & SĐT",
          "Bước 1: Nhập mã OTP gửi đến email mới. Sau khi xác nhận, bạn sẽ nhận mã đổi số điện thoại qua email hiện tại (email mới sau bước 1).",
          [
            {
              text: "Tiếp tục",
              onPress: () => runContactChange("email"),
            },
          ]
        );
        return;
      }

      if (emailChanged) {
        await runContactChange("email");
        return;
      }

      if (phoneChanged) {
        await runContactChange("phone");
        return;
      }

      if (changedLabels.length > 0) {
        showSuccessToast(`Đã cập nhật ${changedLabels.join(", ")}.`);
      }
      goBack();
    } catch (e: unknown) {
      Alert.alert(
        "Lỗi",
        getApiErrorMessage(e, "Không thể cập nhật hồ sơ. Kiểm tra kết nối tới máy chủ.")
      );
    }
  };

  const submitOtp = async () => {
    const kind = otpModal.kind;
    if (!kind || otp.trim().length < 6) {
      Alert.alert("Lỗi", "Nhập đủ 6 số OTP");
      return;
    }
    setOtpBusy(true);
    try {
      await verifyContact(kind, otp.trim());
      setOtpModal({ open: false, kind: null });
      setOtp("");
      if (kind === "email") baseline.current.email = email.trim();
      if (kind === "phone") {
        baseline.current.phone = (
          pendingNewPhoneRef.current ?? phone
        ).trim();
        pendingNewPhoneRef.current = null;
      }

      const targetPhone = (pendingNewPhoneRef.current ?? phone).trim();
      const phoneStillPending =
        pendingNewPhoneRef.current !== null ||
        targetPhone !== baseline.current.phone;
      const emailStillPending = email.trim() !== baseline.current.email;

      if (kind === "email" && phoneStillPending) {
        Alert.alert(
          "Đã đổi email",
          "Tiếp theo: mã xác nhận đổi số điện thoại sẽ được gửi đến email mới của bạn.",
          [
            {
              text: "Để sau",
              style: "cancel",
              onPress: () => {
                pendingNewPhoneRef.current = null;
                setPhone(profile.phone);
                goBack();
              },
            },
            {
              text: "Gửi mã",
              onPress: () => {
                void runContactChange("phone");
              },
            },
          ]
        );
        return;
      }
      if (kind === "phone" && emailStillPending) {
        Alert.alert("Tiếp theo", "Xác nhận đổi email?", [
          { text: "Để sau", style: "cancel", onPress: () => goBack() },
          { text: "Gửi mã", onPress: () => runContactChange("email") },
        ]);
        return;
      }

      showSuccessToast(
        kind === "email"
          ? "Đã cập nhật email."
          : "Đã cập nhật số điện thoại.",
      );
      goBack();
    } catch (e: unknown) {
      Alert.alert("Lỗi", getApiErrorMessage(e, "Mã OTP không hợp lệ hoặc đã hết hạn."));
    } finally {
      setOtpBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color="#111827" />
        </Pressable>
        <Text style={styles.title}>Chỉnh sửa hồ sơ</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.formCard}>
          <Text style={styles.hint}>
            Đổi email hoặc số điện thoại cần nhập mã OTP gửi về email (hoặc SMS khi
            được cấu hình).
          </Text>

          <Text style={styles.label}>Họ và tên</Text>
          <View style={styles.inputRow}>
            <Ionicons name="person-outline" size={18} color="#6B7280" />
            <TextInput style={styles.input} value={name} onChangeText={setName} />
          </View>

          <Text style={styles.label}>Email</Text>
          <View style={styles.inputRow}>
            <Ionicons name="mail-outline" size={18} color="#6B7280" />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.label}>Ngày sinh</Text>
          <View style={styles.inputRow}>
            <Ionicons name="calendar-outline" size={18} color="#6B7280" />
            <TextInput style={styles.input} value={dob} onChangeText={setDob} />
          </View>

          <Text style={styles.label}>Số điện thoại</Text>
          <View style={styles.inputRow}>
            <Ionicons name="call-outline" size={18} color="#6B7280" />
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} />
          </View>

          <Text style={styles.label}>Quận/Huyện - Phường/Xã</Text>
          <View style={styles.inputRow}>
            <Ionicons name="map-outline" size={18} color="#6B7280" />
            <TextInput
              style={styles.input}
              value={district}
              onChangeText={setDistrict}
            />
          </View>

          <Text style={styles.label}>Địa chỉ</Text>
          <TextInput
            style={styles.addressInput}
            multiline
            numberOfLines={4}
            value={address}
            onChangeText={setAddress}
            textAlignVertical="top"
            maxLength={200}
          />
          <Text style={styles.helperText}>{address.length}/200</Text>

          <Pressable
            style={[styles.updateButton, isLoading && styles.updateButtonDisabled]}
            onPress={onSaveProfile}
            disabled={isLoading || otpBusy}
          >
            <Text style={styles.updateText}>
              {isLoading || otpBusy ? "Đang xử lý..." : "Cập nhật"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={otpModal.open} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Nhập mã OTP{" "}
              {otpModal.kind === "email" ? "(đổi email)" : "(đổi số điện thoại)"}
            </Text>
            <TextInput
              style={styles.otpInput}
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="••••••"
            />
            <View style={styles.modalRow}>
              <Pressable
                style={styles.modalSecondary}
                onPress={closeOtpModal}
              >
                <Text style={styles.modalSecondaryText}>Hủy</Text>
              </Pressable>
              <Pressable style={styles.modalPrimary} onPress={submitOtp}>
                <Text style={styles.modalPrimaryText}>Xác nhận</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    marginBottom: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  placeholder: {
    width: 36,
    height: 36,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
  },
  formCard: {
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 16,
    ...COLLECTION.shadow,
  },
  hint: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    color: "#111827",
    marginBottom: 8,
    marginTop: 10,
    fontWeight: "600",
  },
  inputRow: {
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#1F2937",
  },
  addressInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F8FAFC",
    minHeight: 110,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#1F2937",
  },
  helperText: {
    marginTop: 6,
    color: "#94A3B8",
    fontSize: 11,
    textAlign: "right",
  },
  updateButton: {
    height: 46,
    borderRadius: 999,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  updateButtonDisabled: {
    opacity: 0.7,
  },
  updateText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
    textAlign: "center",
  },
  otpInput: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    padding: 12,
    fontSize: 22,
    letterSpacing: 8,
    textAlign: "center",
    fontWeight: "700",
  },
  modalRow: {
    flexDirection: "row",
    columnGap: 10,
    marginTop: 16,
  },
  modalSecondary: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  modalSecondaryText: {
    fontWeight: "600",
    color: "#334155",
  },
  modalPrimary: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryText: {
    color: "#fff",
    fontWeight: "700",
  },
});
