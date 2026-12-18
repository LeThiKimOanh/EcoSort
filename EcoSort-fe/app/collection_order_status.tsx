import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { showAppDialog } from "@/components/ui/AppDialog";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import CollectionLiveMap from "@/components/post/CollectionLiveMap";
import {
  ensureChatConversation,
  getUnreadChatCounts,
} from "@/services/chat.service";
import { COLLECTION } from "@/styles/collection.theme";
import {
  getCollectionPostById,
  getCollectorRatingSummary,
  updateOwnerContact,
} from "@/services/collection_post.service";
import { ServiceStars } from "@/components/collection/ServiceStars";

function mapPoint(lat: unknown, lng: unknown) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude };
}

function distanceMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const earth = 6371000;
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(to.latitude - from.latitude);
  const dLon = rad(to.longitude - from.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.latitude)) *
      Math.cos(rad(to.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
}

function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.max(1, Math.round(meters))} m`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export default function CollectionOrderStatusScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    postId?: string | string[];
    collectorName?: string | string[];
    collectorPhone?: string | string[];
  }>();
  const postId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;
  const collectorName = Array.isArray(params.collectorName)
    ? params.collectorName[0]
    : params.collectorName;
  const collectorPhone = Array.isArray(params.collectorPhone)
    ? params.collectorPhone[0]
    : params.collectorPhone;

  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [post, setPost] = useState<any>(null);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpening, setChatOpening] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [serviceScore, setServiceScore] = useState<{
    average: number | null;
    count: number;
  }>({ average: null, count: 0 });

  useEffect(() => {
    if (!postId) return;
    let active = true;
    const load = (first: boolean) => {
      getCollectionPostById(postId)
        .then((data) => {
          if (!active) return;
          setPost(data);
          const collectorId = data?.collector_id;
          if (collectorId) {
            getCollectorRatingSummary(String(collectorId))
              .then((res) => {
                if (!active) return;
                const average = Number(res?.data?.average);

                const count = Number(res?.data?.count);
                setServiceScore({
                  average: Number.isFinite(average) ? average : 0,
                  count: Number.isFinite(count) ? count : 0,
                });
              })
              .catch(() => {
                if (active) setServiceScore({ average: 0, count: 0 });
              });
          }
          if (first) {
            setAddress(String(data?.address || ""));
            setPhone(String(data?.contact_phone || ""));
          }
        })
        .catch(() => {
          if (active && first)
            showAppDialog("Lỗi", "Không tải được tình trạng đơn.");
        })
        .finally(() => {
          if (active && first) setLoading(false);
        });
    };
    load(true);
    const refreshUnread = () => {
      if (!postId) return;
      getUnreadChatCounts()
        .then((counts) => setUnreadCount(Number(counts[postId]) || 0))
        .catch(() => setUnreadCount(0));
    };
    refreshUnread();
    const timer = setInterval(() => {
      load(false);
      refreshUnread();
    }, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [postId]);

  const saveContact = async () => {
    if (!postId || saving) return;
    try {
      setSaving(true);
      await updateOwnerContact(postId, {
        address: address.trim(),
        contactPhone: phone.trim(),
      });
      setPost((current: any) => ({
        ...current,
        address: address.trim(),
        contact_phone: phone.trim(),
      }));
      showAppDialog(
        "Đã cập nhật",
        "Người thu gom sẽ thấy địa chỉ và số điện thoại mới.",
      );
      setEditing(false);
    } catch (err: any) {
      showAppDialog(
        "Không lưu được",
        err?.response?.data?.message || "Không cập nhật được thông tin.",
      );
    } finally {
      setSaving(false);
    }
  };

  const callCollector = () => {
    const value = String(collectorPhone || "").trim();
    if (!value) {
      showAppDialog("Không có số", "Chưa có số điện thoại người thu gom.");
      return;
    }
    Linking.openURL(`tel:${value}`);
  };

  const openChat = async () => {
    if (!postId || chatOpening) {
      if (!postId) showAppDialog("Không mở được chat", "Thiếu mã đơn thu gom.");
      return;
    }

    try {
      setChatOpening(true);
      const conversation = await ensureChatConversation(postId);
      router.push({
        pathname: "/chat",
        params: {
          conversationId: conversation.conversation_id,
          participantName: conversation.participant_name || collectorName || "",
          postTitle: conversation.post_title || post?.title || "Đơn thu gom",
        },
      });
    } catch (err: any) {
      showAppDialog(
        "Không mở được chat",
        err?.response?.data?.message ||
          "Không tải được phòng chat của đơn này.",
      );
    } finally {
      setChatOpening(false);
    }
  };

  const pickup = mapPoint(post?.latitude, post?.longitude);
  const collector = mapPoint(
    post?.collector_latitude,
    post?.collector_longitude,
  );
  const meters = pickup && collector ? distanceMeters(collector, pickup) : null;
  const arrived =
    !!post?.collector_arrived_at || (meters != null && meters <= 200);
  const moving = !arrived && collector != null;
  const waitingToStart = !arrived && !moving;
  const trackText = arrived
    ? "Người thu gom đã đến gần chỗ hẹn."
    : moving
      ? `Còn khoảng ${formatDistance(meters as number)}. Chấm cam là người thu gom, chấm xanh là chỗ hẹn.`
      : "Bản đồ nằm trong app. Đường xanh hiện khi người thu gom bấm Bắt đầu thu gom.";

  const startEdit = () => {
    setAddress(String(post?.address || address));
    setPhone(String(post?.contact_phone || phone));
    setMenuOpen(false);
    setEditing(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons
            name="chevron-back"
            size={22}
            color={COLLECTION.greenDark}
          />
        </Pressable>
        <Text style={styles.headerTitle}>Tình trạng đơn</Text>
        <View style={styles.iconBtn} />
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.statusHero, arrived && styles.statusHeroDone]}>
              <View style={styles.statusTop}>
                <View style={[styles.liveDot, arrived && styles.liveDotDone]} />
                <Text style={styles.statusTitle}>
                  {arrived
                    ? "Đã đến gần"
                    : waitingToStart
                      ? "Chưa xuất phát"
                      : "Đang diễn ra"}
                </Text>
              </View>
              <Text style={styles.statusBody}>
                {arrived
                  ? "Người thu gom đã đến gần vị trí thu gom của bạn. Hãy chuẩn bị đồ và chú ý điện thoại."
                  : waitingToStart
                    ? "Người thu gom đã nhận đơn nhưng chưa bấm Bắt đầu thu gom. Vị trí sẽ hiện khi họ bắt đầu di chuyển."
                    : "Người thu gom đang đến vị trí thu gom của bạn. Vui lòng chú ý thông báo khi họ tới gần chỗ hẹn."}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.section}>Theo dõi đường đi</Text>
              {pickup || collector ? (
                <CollectionLiveMap pickup={pickup} collector={collector} />
              ) : (
                <View style={styles.mapEmpty}>
                  <Ionicons
                    name="map-outline"
                    size={28}
                    color={COLLECTION.green}
                  />
                  <Text style={styles.mapEmptyTitle}>
                    Chưa có điểm trên bản đồ
                  </Text>
                  <Text style={styles.hint}>
                    Đơn chưa có tọa độ chỗ hẹn. Bản đồ sẽ hiện khi có vị trí thu
                    gom.
                  </Text>
                </View>
              )}
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendSwatch,
                      { backgroundColor: "#C2410C" },
                    ]}
                  />
                  <Text style={styles.legendText}>Người thu gom</Text>
                </View>
                <View style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendSwatch,
                      { backgroundColor: COLLECTION.green },
                    ]}
                  />
                  <Text style={styles.legendText}>Chỗ hẹn</Text>
                </View>
              </View>
              <Text style={arrived ? styles.arrived : styles.hint}>
                {trackText}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>Người thu gom</Text>
              <Text style={styles.title}>
                {collectorName || post?.collector_full_name || "Đang cập nhật"}
              </Text>
              <Text style={styles.line}>{post?.title || "Đơn thu gom"}</Text>

              <ServiceStars
                average={serviceScore.average}
                count={serviceScore.count}
                size={18}
              />
              <Text style={styles.line}>
                Số điện thoại: {collectorPhone || "Chưa có"}
              </Text>
              <View style={styles.iconRow}>
                <Pressable style={styles.actionChip} onPress={callCollector}>
                  <Ionicons
                    name="call-outline"
                    size={16}
                    color={COLLECTION.green}
                  />
                  <Text style={styles.actionText}>Gọi điện</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.actionChip,
                    chatOpening && styles.actionChipDisabled,
                  ]}
                  onPress={() => void openChat()}
                  disabled={chatOpening}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={16}
                    color={COLLECTION.green}
                  />
                  <Text style={styles.actionText}>
                    {chatOpening
                      ? "Đang mở..."
                      : unreadCount
                        ? `Chat +${unreadCount > 99 ? 99 : unreadCount}`
                        : "Chat"}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.section}>Các mốc</Text>
              <View style={styles.stepRow}>
                <View style={styles.stepDotDone} />
                <Text style={styles.step}>Đã có người nhận đơn</Text>
              </View>
              <View style={styles.stepRow}>
                <View
                  style={
                    waitingToStart
                      ? styles.stepDot
                      : [styles.stepDotDone, arrived ? null : styles.stepDotNow]
                  }
                />
                <Text style={waitingToStart ? styles.step : styles.stepOn}>
                  {waitingToStart
                    ? "Chờ người thu gom bắt đầu di chuyển"
                    : arrived
                      ? "Đã đến gần chỗ hẹn"
                      : "Đang trên đường đến chỗ bạn"}
                </Text>
              </View>
              <View style={styles.stepRow}>
                <View style={styles.stepDot} />
                <Text style={styles.step}>
                  Cân xong, người thu gom xác nhận đã giao tiền
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHead}>
                <Text style={styles.section}>Thông tin liên hệ</Text>
                <Pressable
                  onPress={() => setMenuOpen(true)}
                  style={styles.iconBtn}
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={20}
                    color={COLLECTION.greenDark}
                  />
                </Pressable>
              </View>
              <Text style={styles.label}>Địa chỉ chỗ hẹn</Text>
              {editing ? (
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  style={styles.input}
                  placeholder="Địa chỉ thu gom"
                  placeholderTextColor={COLLECTION.soft}
                />
              ) : (
                <Text style={styles.line}>{address || "Chưa có địa chỉ"}</Text>
              )}
              <Text style={styles.label}>Số điện thoại của bạn</Text>
              {editing ? (
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  style={styles.input}
                  keyboardType="phone-pad"
                  placeholder="Số điện thoại"
                  placeholderTextColor={COLLECTION.soft}
                />
              ) : (
                <Text style={styles.line}>{phone || "Chưa có số"}</Text>
              )}
              {editing ? (
                <View style={styles.editRow}>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => {
                      setAddress(String(post?.address || ""));
                      setPhone(String(post?.contact_phone || ""));
                      setEditing(false);
                    }}
                  >
                    <Text style={styles.ghostText}>Hủy</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                    onPress={saveContact}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.saveText}>Lưu</Text>
                    )}
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.hint}>
                  Người thu gom dùng địa chỉ và số này để tìm bạn. Muốn đổi, bấm
                  dấu ba chấm.
                </Text>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
      <Modal visible={menuOpen} transparent animationType="fade">
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View style={styles.menuCard}>
            <Pressable style={styles.menuItem} onPress={startEdit}>
              <Ionicons
                name="create-outline"
                size={18}
                color={COLLECTION.greenDark}
              />
              <Text style={styles.menuText}>Chỉnh sửa thông tin liên hệ</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  statusHero: {
    backgroundColor: "#E8F6EE",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#CDEBD8",
    gap: 8,
  },
  statusHeroDone: {
    backgroundColor: "#ECFDF3",
    borderColor: "#86EFAC",
  },
  statusTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#16A34A",
  },
  liveDotDone: { backgroundColor: "#087653" },
  statusTitle: { color: COLLECTION.greenDark, fontSize: 20, fontWeight: "800" },
  statusBody: { color: "#3F6B52", fontSize: 14, lineHeight: 21 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    gap: 10,
    ...COLLECTION.shadow,
  },
  mapEmpty: {
    height: 180,
    borderRadius: 16,
    backgroundColor: "#F3FBF6",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 6,
  },
  mapEmptyTitle: {
    color: COLLECTION.greenDark,
    fontWeight: "800",
    fontSize: 15,
  },
  legendRow: { flexDirection: "row", gap: 16 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: COLLECTION.muted, fontSize: 12, fontWeight: "700" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D5E0D8",
  },
  stepDotDone: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLLECTION.green,
  },
  stepDotNow: { backgroundColor: "#F59E0B" },
  kicker: { color: COLLECTION.info, fontWeight: "800", fontSize: 12 },
  title: { color: COLLECTION.text, fontWeight: "800", fontSize: 18 },
  line: { color: COLLECTION.text, fontSize: 14 },
  section: { color: COLLECTION.greenDark, fontWeight: "800", fontSize: 15 },
  step: { color: COLLECTION.muted, fontSize: 14 },
  stepOn: { color: COLLECTION.green, fontWeight: "800", fontSize: 14 },
  hint: { color: COLLECTION.muted, fontSize: 13, lineHeight: 18 },
  arrived: {
    color: COLLECTION.greenDark,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "800",
  },
  label: { color: COLLECTION.muted, fontSize: 12, fontWeight: "700" },
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    paddingHorizontal: 12,
    color: COLLECTION.text,
    backgroundColor: "#FAFCFB",
  },
  iconRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
  },
  actionChipDisabled: { opacity: 0.6 },
  actionText: { color: COLLECTION.green, fontWeight: "800" },
  routeBtn: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: COLLECTION.greenDark,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editRow: { flexDirection: "row", gap: 8 },
  ghostBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  ghostText: { color: COLLECTION.greenDark, fontWeight: "800" },
  saveBtn: {
    flex: 1.4,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { color: "#fff", fontWeight: "800" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.35)",
    justifyContent: "flex-end",
  },
  menuCard: {
    margin: 16,
    marginBottom: 28,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 8,
  },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14 },
  menuText: { color: COLLECTION.text, fontWeight: "800", fontSize: 15 },
});
