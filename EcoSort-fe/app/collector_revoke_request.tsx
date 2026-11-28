import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";

import CollectionHeader from "@/components/collection/CollectionHeader";
import FadeIn from "@/components/collection/FadeIn";
import { showAppDialog } from "@/components/ui/AppDialog";
import { getMyCollectionOffers } from "@/services/collection_post.service";
import { COLLECTION } from "@/styles/collection.theme";
import { normalizeCollectionFlowStatus } from "@/utils/collection-status";
import {
  getMyRevokeStatus,
  REVOKE_LOCK_MESSAGE,
  submitRevokeRequest,
  type RevokeLockInfo,
  type RevokeRequestDto,
} from "@/services/collector.service";
import { useProfileContext } from "@/contexts/profile-context";

const STATUS_MAP = {
  pending: {
    label: "Chờ xét duyệt",
    color: "#B45309",
    bg: "#FEF3C7",
    icon: "time-outline" as const,
  },
  approved: {
    label: "Đã chấp thuận",
    color: "#047857",
    bg: "#D1FAE5",
    icon: "checkmark-circle-outline" as const,
  },
  rejected: {
    label: "Bị từ chối",
    color: "#DC2626",
    bg: "#FEE2E2",
    icon: "close-circle-outline" as const,
  },
  revoked_by_admin: {
    label: "Đã tước tư cách thu gom",
    color: "#4338CA",
    bg: "#E0E7FF",
    icon: "shield-outline" as const,
  },
};

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN");
}

export default function CollectorRevokeRequestScreen() {
  const { profile, refreshProfile } = useProfileContext();

  const [existing, setExisting] = useState<RevokeRequestDto | null>(null);
  const [lockInfo, setLockInfo] = useState<RevokeLockInfo | null>(null);
  const [resubmitMode, setResubmitMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [reason, setReason] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [confirmedNoPending, setConfirmedNoPending] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const status = await getMyRevokeStatus();
      setExisting(status.request ?? null);
      setLockInfo(status.lock);
      setResubmitMode(false);
    } catch (err: unknown) {
      setExisting(null);
      setLockInfo(null);
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không tải được trạng thái đơn yêu cầu";
      Alert.alert("Lỗi", msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleSubmit = async () => {
    if (reason.trim().length < 20) {
      Alert.alert("Thiếu thông tin", "Lý do hủy phải có ít nhất 20 ký tự.");
      return;
    }
    if (!confirmedNoPending) {
      Alert.alert(
        "Xác nhận cần thiết",
        "Bạn cần xác nhận không còn đơn thu gom đang dang dở.",
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await getMyCollectionOffers();
      const rows = Array.isArray(res?.data) ? res.data : [];
      const stillCollecting = rows.some(
        (row: { status?: string; collection_status?: string }) =>
          String(row.status ?? "").toLowerCase() === "accepted" &&
          normalizeCollectionFlowStatus(row.collection_status) === "COLLECTING",
      );
      if (stillCollecting) {
        showAppDialog(
          "Gửi yêu cầu thất bại",
          "Thực tế trong đơn hàng vẫn còn đơn đang ở trạng thái Đang thu gom.",
          [
            { text: "Đóng", style: "cancel" },
            {
              text: "Kiểm tra",
              onPress: () =>
                router.push({
                  pathname: "/my_pickup_posts",
                  params: { tab: "COLLECTING" },
                }),
            },
          ],
        );
        return;
      }
    } catch {
      Alert.alert("Lỗi", "Không kiểm tra được các đơn thu gom. Vui lòng thử lại.");
      return;
    } finally {
      setSubmitting(false);
    }

    Alert.alert(
      "Xác nhận gửi yêu cầu",
      "Sau khi admin chấp thuận, tài khoản của bạn sẽ quay về người dùng thông thường. Bạn có chắc chắn?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Gửi yêu cầu",
          style: "destructive",
          onPress: async () => {
            try {
              setSubmitting(true);
              await submitRevokeRequest({
                reason: reason.trim(),
                contactNote: contactNote.trim() || undefined,
                pendingOrdersConfirm: confirmedNoPending,
                additionalInfo: additionalInfo.trim() || undefined,
              });
              setReason("");
              setContactNote("");
              setAdditionalInfo("");
              setConfirmedNoPending(false);
              setResubmitMode(false);
              await load();
              await refreshProfile();
              Alert.alert(
                "Đã gửi thành công",
                "Yêu cầu của bạn đã được ghi nhận. Vui lòng chờ admin xét duyệt.",
              );
            } catch (err: unknown) {
              const msg =
                (err as { response?: { data?: { message?: string } } })
                  ?.response?.data?.message || "Không thể gửi yêu cầu";
              Alert.alert("Lỗi", msg);
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  const isLocked = lockInfo?.isLocked === true;
  /** Luôn hiển thị card trạng thái khi đã có đơn (trừ lúc đang mở form gửi lại) */
  const showStatusCard = Boolean(existing) && !resubmitMode;
  const showForm =
    !isLocked && (resubmitMode || (!existing && isApprovedCollector));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <CollectionHeader
        title="Thu hồi quyền thu gom"
        subtitle="Chuyển về tài khoản người dùng thường"
        style={{ marginHorizontal: 0, borderRadius: 0 }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.danger} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <FadeIn>
            <View style={styles.warningBox}>
              <Ionicons name="warning-outline" size={20} color={COLLECTION.warning} />
              <Text style={styles.warningText}>
                Sau khi admin duyệt, tất cả quyền thu gom sẽ bị thu hồi. Bạn vẫn
                có thể đăng ký lại sau.
              </Text>
            </View>
            </FadeIn>

            {showStatusCard ? (
              <ExistingRequestCard
                req={existing!}
                isLocked={isLocked}
                lockMessage={lockInfo?.message || REVOKE_LOCK_MESSAGE}
                onResubmit={() => {
                  setResubmitMode(true);
                  setReason(existing?.reason ?? "");
                  setContactNote(existing?.contactNote ?? "");
                  setAdditionalInfo(existing?.additionalInfo ?? "");
                  setConfirmedNoPending(false);
                }}
              />
            ) : null}

            {isLocked ? (
              <View style={styles.lockBox}>
                <Ionicons name="lock-closed" size={28} color="#B91C1C" />
                <Text style={styles.lockTitle}>Tạm khóa gửi yêu cầu</Text>
                <Text style={styles.lockText}>
                  {lockInfo?.message || REVOKE_LOCK_MESSAGE}
                </Text>
                {lockInfo?.lockedUntil ? (
                  <Text style={styles.lockSub}>
                    Mở lại sau: {fmtDate(lockInfo.lockedUntil)}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {showForm ? (
              <SubmitForm
                reason={reason}
                setReason={setReason}
                contactNote={contactNote}
                setContactNote={setContactNote}
                additionalInfo={additionalInfo}
                setAdditionalInfo={setAdditionalInfo}
                confirmedNoPending={confirmedNoPending}
                setConfirmedNoPending={setConfirmedNoPending}
                submitting={submitting}
                onSubmit={handleSubmit}
                isResubmit={resubmitMode}
                onCancelResubmit={
                  resubmitMode ? () => setResubmitMode(false) : undefined
                }
              />
            ) : null}

            {!isLocked &&
            !showForm &&
            !showStatusCard &&
            !isApprovedCollector ? (
              <View style={styles.center}>
                <Ionicons name="shield-outline" size={40} color="#94A3B8" />
                <Text style={styles.blockedText}>
                  Chỉ tài khoản thu gom đang active mới có thể gửi yêu cầu.
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function ExistingRequestCard({
  req,
  isLocked,
  lockMessage,
  onResubmit,
}: {
  req: RevokeRequestDto;
  isLocked?: boolean;
  lockMessage?: string;
  onResubmit?: () => void;
}) {
  const s = STATUS_MAP[req.status] ?? STATUS_MAP.pending;

  const handleResubmitPress = () => {
    if (isLocked) {
      Alert.alert("Tạm khóa gửi yêu cầu", lockMessage || REVOKE_LOCK_MESSAGE);
      return;
    }
    onResubmit?.();
  };

  return (
    <View style={styles.existingCard}>
      <Text style={styles.statusSectionTitle}>Trạng thái đơn yêu cầu</Text>
      <View style={styles.existingHeader}>
        <Ionicons name={s.icon} size={28} color={s.color} />
        <View style={{ flex: 1 }}>
          <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
            <Text style={[styles.statusBadgeText, { color: s.color }]}>
              {s.label}
            </Text>
          </View>
          <Text style={styles.existingDate}>
            Gửi lúc: {fmtDate(req.createdAt)}
          </Text>
        </View>
      </View>

      <SectionRow label="Lý do bạn gửi" value={req.reason} />
      {req.contactNote ? (
        <SectionRow label="Liên hệ bổ sung" value={req.contactNote} />
      ) : null}
      {req.additionalInfo ? (
        <SectionRow label="Thông tin thêm" value={req.additionalInfo} />
      ) : null}

      {req.status === "rejected" && req.adminNote ? (
        <View style={styles.adminNoteBox}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color="#DC2626"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.adminNoteLabel}>Lý do admin từ chối</Text>
            <Text style={styles.adminNoteText}>{req.adminNote}</Text>
          </View>
        </View>
      ) : null}

      {req.status === "revoked_by_admin" && req.adminNote ? (
        <View
          style={[
            styles.adminNoteBox,
            { backgroundColor: "#EEF2FF", borderColor: "#C7D2FE" },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={16}
            color="#4338CA"
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.adminNoteLabel, { color: "#4338CA" }]}>
              Ghi chú xử lý
            </Text>
            <Text style={[styles.adminNoteText, { color: "#312E81" }]}>
              {req.adminNote}
            </Text>
          </View>
        </View>
      ) : null}

      {req.status === "approved" || req.status === "revoked_by_admin" ? (
        <View
          style={
            req.status === "approved"
              ? styles.approvedNote
              : [styles.approvedNote, { backgroundColor: "#EEF2FF" }]
          }
        >
          <Ionicons
            name={
              req.status === "approved"
                ? "checkmark-circle"
                : "shield-checkmark"
            }
            size={18}
            color={req.status === "approved" ? "#047857" : "#4338CA"}
          />
          <Text
            style={[
              styles.approvedText,
              req.status === "revoked_by_admin" && { color: "#312E81" },
            ]}
          >
            {req.status === "approved"
              ? "Tài khoản của bạn đã được chuyển về người dùng thông thường."
              : "Admin đã tước tư cách thu gom trực tiếp. Đơn yêu cầu hủy tư cách không còn hiệu lực."}
          </Text>
        </View>
      ) : null}

      {req.reviewedAt ? (
        <Text style={styles.reviewedAt}>
          {req.status === "approved"
            ? "Chấp thuận"
            : req.status === "revoked_by_admin"
              ? "Xử lý"
              : "Xét duyệt"}{" "}
          lúc: {fmtDate(req.reviewedAt)}
          {req.reviewedBy ? ` · Bởi: ${req.reviewedBy}` : ""}
        </Text>
      ) : null}

      {req.status === "rejected" ? (
        <Pressable
          style={[styles.resubmitBtn, isLocked && styles.resubmitBtnDisabled]}
          onPress={handleResubmitPress}
        >
          <Ionicons name="refresh-outline" size={18} color="#fff" />
          <Text style={styles.resubmitBtnText}>
            Gửi lại đơn yêu cầu hủy tư cách
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SectionRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <Text style={styles.sectionValue}>{value}</Text>
    </View>
  );
}

function SubmitForm({
  reason,
  setReason,
  contactNote,
  setContactNote,
  additionalInfo,
  setAdditionalInfo,
  confirmedNoPending,
  setConfirmedNoPending,
  submitting,
  onSubmit,
  isResubmit,
  onCancelResubmit,
}: {
  reason: string;
  setReason: (v: string) => void;
  contactNote: string;
  setContactNote: (v: string) => void;
  additionalInfo: string;
  setAdditionalInfo: (v: string) => void;
  confirmedNoPending: boolean;
  setConfirmedNoPending: (v: boolean) => void;
  submitting: boolean;
  onSubmit: () => void;
  isResubmit?: boolean;
  onCancelResubmit?: () => void;
}) {
  return (
    <View style={styles.form}>
      <Text style={styles.formTitle}>
        {isResubmit ? "Gửi lại đơn yêu cầu" : "Đơn yêu cầu hủy tư cách thu gom"}
      </Text>
      <Text style={styles.formSub}>
        Điền đầy đủ thông tin để admin xem xét yêu cầu của bạn
      </Text>

      {/* Lý do — bắt buộc */}
      <FieldBlock
        label="Lý do muốn hủy tư cách *"
        hint="Tối thiểu 20 ký tự. Nêu rõ lý do cá nhân / công việc."
        required
      >
        <TextInput
          style={[
            styles.textarea,
            reason.length > 0 && reason.length < 20 && styles.inputError,
          ]}
          multiline
          numberOfLines={5}
          placeholder="VD: Tôi hiện không có đủ thời gian để tiếp tục công việc thu gom do thay đổi công việc chính..."
          placeholderTextColor="#94A3B8"
          value={reason}
          onChangeText={setReason}
          textAlignVertical="top"
        />
        <Text
          style={[styles.charCount, reason.length < 20 && { color: "#DC2626" }]}
        >
          {reason.length}/20 ký tự tối thiểu
        </Text>
      </FieldBlock>

      {/* Liên hệ bổ sung */}
      <FieldBlock
        label="Số điện thoại / Email liên hệ bổ sung"
        hint="Để admin liên lạc nếu cần làm rõ."
      >
        <TextInput
          style={styles.input}
          placeholder="VD: 0909123456 hoặc email@gmail.com"
          placeholderTextColor="#94A3B8"
          value={contactNote}
          onChangeText={setContactNote}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </FieldBlock>

      {/* Thông tin bổ sung */}
      <FieldBlock
        label="Thông tin bổ sung (không bắt buộc)"
        hint="VD: Các hoàn cảnh đặc biệt, nguyện vọng, kế hoạch trong tương lai..."
      >
        <TextInput
          style={[styles.textarea]}
          multiline
          numberOfLines={4}
          placeholder="Nhập thêm thông tin nếu cần..."
          placeholderTextColor="#94A3B8"
          value={additionalInfo}
          onChangeText={setAdditionalInfo}
          textAlignVertical="top"
        />
      </FieldBlock>

      {/* Xác nhận không còn đơn dở */}
      <View style={styles.checkRow}>
        <Switch
          value={confirmedNoPending}
          onValueChange={setConfirmedNoPending}
          trackColor={{ false: "#CBD5E1", true: "#EF4444" }}
          thumbColor={confirmedNoPending ? "#DC2626" : "#94A3B8"}
        />
        <Text style={styles.checkLabel}>
          Tôi xác nhận không còn đơn thu gom đang dang dở và đã hoàn thành toàn
          bộ nghĩa vụ với người dùng <Text style={{ color: "#DC2626" }}>*</Text>
        </Text>
      </View>

      <View style={styles.formActions}>
        {onCancelResubmit ? (
          <Pressable
            style={styles.cancelBtn}
            onPress={onCancelResubmit}
            disabled={submitting}
          >
            <Text style={styles.cancelBtnText}>Hủy</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={({ pressed }) => [
            styles.submitBtn,
            submitting && styles.submitBtnDisabled,
            onCancelResubmit && { flex: 1 },
            pressed && !submitting && styles.submitBtnPressed,
          ]}
          onPress={onSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="send-outline" size={18} color="#fff" />
              <Text style={styles.submitBtnText}>
                {isResubmit ? "Gửi lại yêu cầu" : "Gửi yêu cầu hủy tư cách"}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function FieldBlock({
  label,
  hint,
  children,
  required,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={{ color: "#DC2626" }}> *</Text> : null}
      </Text>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  warningBox: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: COLLECTION.warningBg,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  warningText: { flex: 1, fontSize: 13, color: "#92400E", lineHeight: 19 },
  form: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  formTitle: { fontSize: 16, fontWeight: "800", color: COLLECTION.text },
  formSub: { fontSize: 12, color: COLLECTION.muted, marginTop: -8 },
  fieldBlock: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#4B5563", textTransform: "uppercase", letterSpacing: 0.5 },
  fieldHint: { fontSize: 11, color: "#9CA3AF", lineHeight: 16 },
  input: {
    borderWidth: 1,
    borderColor: COLLECTION.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: COLLECTION.text,
    backgroundColor: COLLECTION.bg,
  },
  inputError: { borderColor: COLLECTION.danger },
  textarea: {
    borderWidth: 1,
    borderColor: COLLECTION.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 96,
    fontSize: 14,
    color: COLLECTION.text,
    backgroundColor: COLLECTION.bg,
    textAlignVertical: "top",
  },
  charCount: { fontSize: 11, color: "#9CA3AF", alignSelf: "flex-end" },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  checkLabel: { flex: 1, fontSize: 13, color: "#4B5563", lineHeight: 19 },
  submitBtn: {
    flex: 1,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#B91C1C",
    paddingHorizontal: 16,
    borderRadius: 16,
    marginTop: 6,
    shadowColor: "#B91C1C",
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  submitBtnPressed: {
    backgroundColor: "#991B1B",
    transform: [{ scale: 0.985 }],
  },
  submitBtnDisabled: { opacity: 0.65 },
  submitBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  blockedText: {
    marginTop: 12,
    fontSize: 14,
    color: COLLECTION.muted,
    textAlign: "center",
    lineHeight: 21,
  },
  // existing card
  existingCard: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    ...COLLECTION.shadow,
  },
  statusSectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLLECTION.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  existingHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: { fontSize: 12, fontWeight: "700" },
  existingDate: { fontSize: 11, color: "#9CA3AF", marginTop: 4 },
  sectionRow: { gap: 2 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionValue: { fontSize: 14, color: COLLECTION.text, lineHeight: 21 },
  adminNoteBox: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  adminNoteLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
    marginBottom: 3,
  },
  adminNoteText: { fontSize: 13, color: "#7F1D1D", lineHeight: 20 },
  approvedNote: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: "#F0FDF4",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  approvedText: { flex: 1, fontSize: 13, color: COLLECTION.greenDark, lineHeight: 20 },
  reviewedAt: { fontSize: 11, color: "#9CA3AF", marginTop: 4 },
  lockBox: {
    backgroundColor: COLLECTION.dangerBg,
    borderRadius: 20,
    padding: 16,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  lockTitle: { fontSize: 16, fontWeight: "800", color: "#991B1B" },
  lockText: {
    fontSize: 13,
    color: "#7F1D1D",
    textAlign: "center",
    lineHeight: 20,
  },
  lockSub: { fontSize: 11, color: "#B91C1C", marginTop: 4 },
  resubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#DC2626",
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 8,
  },
  resubmitBtnDisabled: {
    backgroundColor: "#9CA3AF",
    opacity: 0.85,
  },
  resubmitBtnText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  formActions: { flexDirection: "row", gap: 10, alignItems: "center" },
  cancelBtn: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cancelBtnText: { fontWeight: "700", color: "#4B5563", fontSize: 14 },
});
