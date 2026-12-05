import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { MapPost } from "./collector-map.types";
import { wasteTypeLabelVi } from "@/utils/collection-status";

type Props = {
  post: MapPost | null;
  onClose: () => void;
  onOpenDetail: (post: MapPost) => void;
};

function formatDistance(km?: number | string) {
  const n = Number(km);
  if (km == null || !Number.isFinite(n)) return null;
  if (n < 1) return `${Math.round(n * 1000)} m`;
  return `${n.toFixed(1)} km`;
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function formatTime(value?: string | null) {
  return value ? value.slice(0, 5) : null;
}

function pickupText(post: MapPost) {
  const date = formatDate(post.pickup_date);
  const from = formatTime(post.pickup_time_from);
  const to = formatTime(post.pickup_time_to);
  const time = from && to ? `${from} - ${to}` : from || to;
  const text = [date, time].filter(Boolean).join(" · ");
  return text || null;
}

function postedAgo(value?: string) {
  if (!value) return null;
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return null;
  const minutes = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (minutes < 1) return "Vừa đăng";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.round(hours / 24)} ngày trước`;
}

function Row({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={16} color="#059669" style={styles.rowIcon} />
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Hộp thoại chi tiết bài đăng nổi trên bản đồ.
 * Nền bản đồ phía sau được làm tối nhẹ, khung cố định chiều cao, nội dung cuộn được,
 * hai nút cố định ở đáy.
 */
export default function PostMapDialog({ post, onClose, onOpenDetail }: Props) {
  const { height, width } = useWindowDimensions();
  const cardHeight = Math.min(height * 0.62, 560);
  const images = post
    ? (post.images?.filter(Boolean) ?? []).length > 0
      ? (post.images as string[])
      : post.image_url
        ? [post.image_url]
        : []
    : [];
  const cardWidth = Math.min(width - 40, 420);
  const distance = post ? formatDistance(post.distance) : null;

  return (
    <Modal
      visible={!!post}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Đóng hộp thoại"
        />
        {post && (
          <View style={[styles.card, { height: cardHeight, width: cardWidth }]}>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator
            >
              {images.length > 0 && (
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  style={styles.gallery}
                >
                  {images.map((uri, i) => (
                    <Image
                      key={`${uri}-${i}`}
                      source={{ uri }}
                      style={[styles.image, { width: cardWidth }]}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              )}

              <View style={styles.body}>
                <Text style={styles.title}>
                  {post.title || "Yêu cầu thu gom"}
                </Text>

                <View style={styles.badges}>
                  {!!post.waste_type && (
                    <View style={styles.badge}>
                      <Ionicons name="leaf" size={12} color="#059669" />
                      <Text style={styles.badgeText}>{wasteTypeLabelVi(post.waste_type)}</Text>
                    </View>
                  )}
                  {post.quantity_value != null && (
                    <View style={styles.badge}>
                      <Ionicons name="scale-outline" size={12} color="#059669" />
                      <Text style={styles.badgeText}>
                        {post.quantity_value} {post.quantity_unit || ""}
                      </Text>
                    </View>
                  )}
                  {!!distance && (
                    <View style={styles.badge}>
                      <Ionicons name="navigate" size={12} color="#059669" />
                      <Text style={styles.badgeText}>{distance}</Text>
                    </View>
                  )}
                </View>

                <Row
                  icon="location-outline"
                  label="Địa chỉ lấy hàng"
                  value={post.address || null}
                />
                <Row
                  icon="calendar-outline"
                  label="Thời gian thu gom"
                  value={pickupText(post)}
                />
                <Row
                  icon="person-outline"
                  label="Người đăng"
                  value={post.full_name || null}
                />
                <Row
                  icon="time-outline"
                  label="Đăng lúc"
                  value={postedAgo(post.created_at)}
                />
                <Row
                  icon="document-text-outline"
                  label="Mô tả"
                  value={post.description?.trim() || null}
                />
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                style={({ pressed }) => [
                  styles.btn,
                  styles.btnGhost,
                  pressed && styles.pressed,
                ]}
                onPress={onClose}
              >
                <Ionicons name="arrow-back" size={16} color="#059669" />
                <Text style={styles.btnGhostText}>Quay lại</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.btn,
                  styles.btnPrimary,
                  pressed && styles.pressed,
                ]}
                onPress={() => onOpenDetail(post)}
              >
                <Text style={styles.btnPrimaryText}>Xem chi tiết</Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 8 },
  gallery: { height: 170, backgroundColor: "#E2E8F0" },
  image: { height: 170 },
  body: { padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  badgeText: { fontSize: 12, fontWeight: "700", color: "#047857" },
  row: { flexDirection: "row", gap: 10, marginTop: 4 },
  rowIcon: { marginTop: 2 },
  rowBody: { flex: 1 },
  rowLabel: { fontSize: 11, fontWeight: "600", color: "#94A3B8" },
  rowValue: { fontSize: 14, color: "#1E293B", lineHeight: 20, marginTop: 1 },
  footer: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#fff",
  },
  btn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  btnGhost: {
    borderWidth: 1,
    borderColor: "#A7F3D0",
    backgroundColor: "#F0FDF4",
  },
  btnGhostText: { fontSize: 14, fontWeight: "700", color: "#059669" },
  btnPrimary: { flex: 1.3, backgroundColor: "#10B981" },
  btnPrimaryText: { fontSize: 14, fontWeight: "800", color: "#fff" },
  pressed: { opacity: 0.85 },
});
