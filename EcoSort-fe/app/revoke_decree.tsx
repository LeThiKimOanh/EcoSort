import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

function fmtDate(iso?: string | null) {
  if (!iso) return new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function fmtFull(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN");
}

export default function RevokeDecreeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const reason = Array.isArray(params.reason) ? params.reason[0] : (params.reason ?? "");
  const reviewedBy = Array.isArray(params.reviewedBy) ? params.reviewedBy[0] : (params.reviewedBy ?? "Ban quản trị EcoSort");
  const revokedAt = Array.isArray(params.revokedAt) ? params.revokedAt[0] : (params.revokedAt ?? "");
  let violations: string[] = [];
  try {
    const raw = Array.isArray(params.violations) ? params.violations[0] : (params.violations ?? "");
    if (raw) violations = JSON.parse(raw);
  } catch { /* ignore */ }

  const isApproved = (Array.isArray(params.type) ? params.type[0] : params.type) === "approved";
  const isRejected = (Array.isArray(params.type) ? params.type[0] : params.type) === "rejected";

  const titleMap = {
    revoked_by_admin: "QUYẾT ĐỊNH THU HỒI TƯ CÁCH NGƯỜI THU GOM",
    approved: "THÔNG BÁO CHẤP THUẬN HỦY TƯ CÁCH NGƯỜI THU GOM",
    rejected: "THÔNG BÁO TỪ CHỐI YÊU CẦU HỦY TƯ CÁCH NGƯỜI THU GOM",
  };
  const type = Array.isArray(params.type) ? params.type[0] : (params.type ?? "revoked_by_admin");
  const title = titleMap[type as keyof typeof titleMap] ?? titleMap.revoked_by_admin;

  const headerColors: [string, string] =
    type === "approved" ? ["#059669", "#10B981"] :
    type === "rejected" ? ["#D97706", "#F59E0B"] :
    ["#7C3AED", "#9333EA"];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <LinearGradient colors={headerColors} style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Quyết định chính thức</Text>
        <View style={{ width: 36 }} />
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Phần đầu văn kiện */}
        <View style={styles.documentContainer}>
          {/* Logo/Quốc huy */}
          <View style={styles.crest}>
            <Image
              source={require("@/assets/images/logo-ecosort.jpg")}
              style={styles.crestLogo}
            />
            <Text style={styles.crestSub}>Nền tảng phân loại & thu gom rác thải</Text>
          </View>

          {/* Tiêu đề */}
          <View style={styles.docTitleBlock}>
            <Text style={styles.docTitle}>{title}</Text>
            <Text style={styles.docSubtitle}>Số: ECO/{new Date().getFullYear()}/QLNG</Text>
            <View style={styles.dividerThick} />
          </View>

          {/* Căn cứ */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CĂN CỨ PHÁP LÝ</Text>
            <Text style={styles.justification}>
              - Dựa trên Điều khoản Sử dụng và Quy chế Hoạt động của nền tảng EcoSort;{"\n"}
              - Dựa trên quy định về tiêu chuẩn và nghĩa vụ của Người thu gom;{"\n"}
              - Dựa trên kết quả xem xét, đánh giá của Ban quản trị;
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Nội dung chính */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>NỘI DUNG QUYẾT ĐỊNH</Text>

            {type === "revoked_by_admin" ? (
              <>
                <Text style={styles.bodyText}>
                  Ban quản trị EcoSort quyết định <Text style={styles.bold}>thu hồi tư cách Người thu gom</Text> của
                  tài khoản liên quan kể từ thời điểm nhận được thông báo này.
                </Text>

                {violations.length > 0 ? (
                  <View style={styles.violationBlock}>
                    <Text style={styles.violationTitle}>Vi phạm được xác định:</Text>
                    {violations.map((v, i) => (
                      <View key={i} style={styles.violationRow}>
                        <Ionicons name="alert-circle-outline" size={14} color="#DC2626" />
                        <Text style={styles.violationItem}>{v}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Text style={[styles.bodyText, { marginTop: 12 }]}>
                  <Text style={styles.bold}>Lý do cụ thể:{"\n"}</Text>
                  {reason || "Không có lý do được ghi nhận."}
                </Text>

                <View style={styles.consequenceBox}>
                  <Text style={styles.consequenceTitle}>Hiệu lực quyết định:</Text>
                  <Text style={styles.consequenceText}>
                    • Tài khoản đã được chuyển về vai trò Người dùng thông thường.{"\n"}
                    • Mọi quyền hạn thu gom bị thu hồi ngay lập tức.{"\n"}
                    • Lịch sử giao dịch được lưu lại theo quy định.
                  </Text>
                </View>
              </>
            ) : type === "approved" ? (
              <>
                <Text style={styles.bodyText}>
                  Ban quản trị EcoSort đã xem xét và <Text style={styles.bold}>chấp thuận</Text> yêu cầu
                  hủy tư cách Người thu gom của tài khoản. Tài khoản đã được chuyển về vai trò
                  Người dùng thông thường.
                </Text>
                <View style={[styles.consequenceBox, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
                  <Text style={[styles.consequenceTitle, { color: "#065F46" }]}>Lưu ý:</Text>
                  <Text style={[styles.consequenceText, { color: "#065F46" }]}>
                    • Tài khoản đã chuyển thành công về Người dùng.{"\n"}
                    • Bạn có thể đăng ký lại tư cách thu gom trong tương lai.{"\n"}
                    • Cảm ơn đã đóng góp cho cộng đồng EcoSort!
                  </Text>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.bodyText}>
                  Ban quản trị EcoSort đã xem xét và <Text style={styles.bold}>từ chối</Text> yêu cầu
                  hủy tư cách Người thu gom của bạn.
                </Text>
                <View style={[styles.consequenceBox, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}>
                  <Text style={[styles.consequenceTitle, { color: "#92400E" }]}>Lý do từ chối:</Text>
                  <Text style={[styles.consequenceText, { color: "#78350F" }]}>{reason || "Không đủ căn cứ."}</Text>
                </View>
                <Text style={[styles.bodyText, { marginTop: 10 }]}>
                  Tư cách Người thu gom của bạn <Text style={styles.bold}>vẫn được duy trì</Text>.
                  Nếu có thắc mắc, vui lòng liên hệ hỗ trợ hoặc gửi lại đơn với thông tin bổ sung.
                </Text>
              </>
            )}
          </View>

          <View style={styles.divider} />

          {/* Chữ ký */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>XÁC NHẬN</Text>
            <View style={styles.signatureBlock}>
              <View style={styles.signatureCol}>
                <Text style={styles.sigLabel}>Ngày ban hành</Text>
                <Text style={styles.sigValue}>{fmtDate(revokedAt || new Date().toISOString())}</Text>
              </View>
              <View style={[styles.signatureCol, { alignItems: "center" }]}>
                <Ionicons name="shield-checkmark-outline" size={36} color="#059669" />
                <Text style={[styles.sigLabel, { textAlign: "center", marginTop: 4 }]}>Đã xác thực</Text>
              </View>
              <View style={[styles.signatureCol, { alignItems: "flex-end" }]}>
                <Text style={styles.sigLabel}>Xét duyệt bởi</Text>
                <Text style={styles.sigValue}>{reviewedBy || "Ban quản trị"}</Text>
              </View>
            </View>
          </View>

          {/* Watermark */}
          <View style={styles.watermark}>
            <Text style={styles.watermarkText}>ECOSORT · TÀI LIỆU CHÍNH THỨC · {new Date().getFullYear()}</Text>
          </View>
        </View>

        <Pressable style={styles.backBtnBottom} onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={16} color="#475569" />
          <Text style={styles.backBtnBottomText}>Quay lại thông báo</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 12, paddingVertical: 10, gap: 8,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "800", textAlign: "center" },
  scroll: { padding: 14, paddingBottom: 36 },
  documentContainer: {
    backgroundColor: "#fff",
    borderRadius: 16, overflow: "hidden",
    borderWidth: 1, borderColor: "#E2E8F0",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 12,
    elevation: 4,
  },
  crest: {
    alignItems: "center", paddingVertical: 24,
    backgroundColor: "#F0FDF4",
    borderBottomWidth: 2, borderBottomColor: "#BBF7D0",
  },
  crestLogo: {
    width: 84,
    height: 84,
    borderRadius: 18,
    marginBottom: 8,
  },
  crestSub: { fontSize: 11, color: "#6B7280", marginTop: 2 },
  docTitleBlock: { padding: 20, alignItems: "center", backgroundColor: "#FAFAFA" },
  docTitle: {
    fontSize: 14, fontWeight: "900", color: "#0F172A",
    textAlign: "center", lineHeight: 22, textTransform: "uppercase",
  },
  docSubtitle: { fontSize: 11, color: "#94A3B8", marginTop: 6 },
  dividerThick: {
    height: 3, backgroundColor: "#059669",
    width: 60, borderRadius: 2, marginTop: 12,
  },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginHorizontal: 16 },
  section: { padding: 20, gap: 10 },
  sectionTitle: {
    fontSize: 11, fontWeight: "900", color: "#059669",
    textTransform: "uppercase", letterSpacing: 1,
    borderLeftWidth: 3, borderLeftColor: "#059669",
    paddingLeft: 8, marginBottom: 4,
  },
  justification: { fontSize: 13, color: "#475569", lineHeight: 22 },
  bodyText: { fontSize: 14, color: "#1E293B", lineHeight: 22 },
  bold: { fontWeight: "800" },
  violationBlock: {
    backgroundColor: "#FFF1F2", borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: "#FCA5A5", gap: 6,
  },
  violationTitle: { fontSize: 12, fontWeight: "700", color: "#DC2626", marginBottom: 4 },
  violationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  violationItem: { fontSize: 13, color: "#7F1D1D", flex: 1 },
  consequenceBox: {
    backgroundColor: "#FFF5F5", borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: "#FCA5A5",
    marginTop: 6, gap: 6,
  },
  consequenceTitle: { fontSize: 12, fontWeight: "700", color: "#7F1D1D" },
  consequenceText: { fontSize: 13, color: "#7F1D1D", lineHeight: 20 },
  signatureBlock: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "flex-start",
  },
  signatureCol: { flex: 1 },
  sigLabel: { fontSize: 11, color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" },
  sigValue: { fontSize: 13, fontWeight: "700", color: "#1E293B", marginTop: 3 },
  watermark: {
    paddingVertical: 12,
    backgroundColor: "#F8FAFC",
    borderTopWidth: 1, borderTopColor: "#E2E8F0",
    alignItems: "center",
  },
  watermarkText: { fontSize: 9, color: "#CBD5E1", letterSpacing: 2 },
  backBtnBottom: {
    flexDirection: "row", alignItems: "center", gap: 4,
    justifyContent: "center", paddingVertical: 16,
  },
  backBtnBottomText: { fontSize: 13, color: "#475569", fontWeight: "600" },
});
