import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  pointCoordinate,
  pointMeta,
  WASTE_LABELS,
  type CollectionPoint,
} from "./points-map.types";

type Props = {
  point: CollectionPoint | null;
  onClose: () => void;
};

function formatDistance(km?: number | string) {
  const n = Number(km);
  if (km == null || !Number.isFinite(n)) return null;
  if (n < 1) return `${Math.round(n * 1000)} m`;
  return `${n.toFixed(1)} km`;
}

function Row({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | null | undefined;
  onPress?: () => void;
}) {
  if (!value) return null;
  const content = (
    <View style={styles.row}>
      <Ionicons name={icon} size={16} color="#10B981" style={styles.rowIcon} />
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={[styles.rowValue, onPress && styles.rowLink]}>{value}</Text>
      </View>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

function openDirections(point: CollectionPoint) {
  const coord = pointCoordinate(point);
  if (!coord) return;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${coord.latitude},${coord.longitude}&travelmode=driving`;
  Linking.openURL(url).catch(() =>
    Alert.alert("Lỗi", "Không mở được ứng dụng bản đồ."),
  );
}

/** Hộp thoại thông tin điểm thu gom nổi trên bản đồ (nền tối nhẹ, nội dung cuộn, 2 nút ở đáy). */
export default function PointDialog({ point, onClose }: Props) {
  const { height, width } = useWindowDimensions();
  const cardHeight = Math.min(height * 0.58, 520);
  const cardWidth = Math.min(width - 40, 420);
  const meta = pointMeta(point?.point_type);
  const distance = point ? formatDistance(point.distance) : null;
  const wasteTypes = point?.waste_types ?? [];

  return (
    <Modal
      visible={!!point}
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
        {point && (
          <View style={[styles.card, { height: cardHeight, width: cardWidth }]}>
            <View style={styles.header}>
              <View style={styles.headerIcon}>
                <Ionicons name={meta.icon} size={22} color="#7C3AED" />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.headerType}>{meta.label}</Text>
                <Text style={styles.headerName} numberOfLines={2}>
                  {point.name}
                </Text>
              </View>
              {!!distance && (
                <View style={styles.distBadge}>
                  <Ionicons name="navigate" size={11} color="#059669" />
                  <Text style={styles.distText}>
                    {distance}
                  </Text>
                </View>
              )}
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.body}
              showsVerticalScrollIndicator
            >
              <Row icon="location-outline" label="Địa chỉ" value={point.address} />
              <Row
                icon="time-outline"
                label="Giờ mở cửa"
                value={point.opening_hours}
              />
              <Row
                icon="call-outline"
                label="Điện thoại (chạm để gọi)"
                value={point.phone}
                onPress={() => Linking.openURL(`tel:${point.phone}`)}
              />

              {wasteTypes.length > 0 && (
                <View style={styles.row}>
                  <Ionicons
                    name="leaf-outline"
                    size={16}
                    color="#10B981"
                    style={styles.rowIcon}
                  />
                  <View style={styles.rowBody}>
                    <Text style={styles.rowLabel}>Loại rác nhận</Text>
                    <View style={styles.chips}>
                      {wasteTypes.map((t) => (
                        <View key={t} style={styles.chip}>
                          <Text style={styles.chipText}>
                            {WASTE_LABELS[t] ?? t}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              )}

              <Row
                icon="document-text-outline"
                label="Mô tả"
                value={point.description?.trim()}
              />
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
                onPress={() => openDirections(point)}
              >
                <Ionicons name="trail-sign" size={16} color="#fff" />
                <Text style={styles.btnPrimaryText}>Chỉ đường</Text>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1, minWidth: 0 },
  headerType: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.85)",
    textTransform: "uppercase",
  },
  headerName: { fontSize: 17, fontWeight: "800", color: "#fff", marginTop: 2 },
  distBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  distText: { fontSize: 11, fontWeight: "800", color: "#059669" },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 12 },
  row: { flexDirection: "row", gap: 10 },
  rowIcon: { marginTop: 2 },
  rowBody: { flex: 1 },
  rowLabel: { fontSize: 11, fontWeight: "600", color: "#94A3B8" },
  rowValue: { fontSize: 14, color: "#1E293B", lineHeight: 20, marginTop: 1 },
  rowLink: { color: "#059669", fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  chip: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  chipText: { fontSize: 12, fontWeight: "700", color: "#059669" },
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
    backgroundColor: "#ECFDF5",
  },
  btnGhostText: { fontSize: 14, fontWeight: "700", color: "#059669" },
  btnPrimary: { flex: 1.3, backgroundColor: "#10B981" },
  btnPrimaryText: { fontSize: 14, fontWeight: "800", color: "#fff" },
  pressed: { opacity: 0.85 },
});
