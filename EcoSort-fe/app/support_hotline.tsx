import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import CollectionHeader from "@/components/collection/CollectionHeader";
import { COLLECTION } from "@/styles/collection.theme";
import {
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_LABEL,
  SUPPORT_HOURS,
} from "@/constants/support";

function ActionRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.actionHit} onPress={onPress}>
      <View style={styles.actionRow}>
        <View style={styles.actionIcon}>
          <Ionicons name={icon} size={18} color={COLLECTION.green} />
        </View>
        <View style={styles.actionBody}>
          <Text style={styles.actionLabel}>{label}</Text>
          <Text style={styles.actionValue}>{value}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLLECTION.soft} />
      </View>
    </Pressable>
  );
}

export default function SupportHotlineScreen() {
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <CollectionHeader
        title="Tổng đài hỗ trợ"
        subtitle="Admin tra cứu giúp khi bạn không còn thấy đơn trên app"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.lead}>
            Gọi hoặc gửi email cho tổng đài. Admin xem biên lai trong mục Lịch
            sử giao dịch và đọc lại thông tin đơn cho bạn. App không tự mở lại
            đơn đã ẩn.
          </Text>
          <Text style={styles.hours}>Giờ hỗ trợ: {SUPPORT_HOURS}</Text>
          <ActionRow
            icon="call-outline"
            label="Gọi tổng đài"
            value={SUPPORT_HOTLINE_LABEL}
            onPress={() => void Linking.openURL(`tel:${SUPPORT_HOTLINE}`)}
          />
          <ActionRow
            icon="mail-outline"
            label="Gửi email"
            value={SUPPORT_EMAIL}
            onPress={() =>
              void Linking.openURL(
                `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Hỗ trợ EcoSort")}`,
              )
            }
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Khi xin tra cứu đơn đã ẩn</Text>
          <Text style={styles.item}>Mã biên lai, 8 ký tự trên phiếu.</Text>
          <Text style={styles.item}>Số điện thoại tài khoản EcoSort.</Text>
          <Text style={styles.item}>Ngày thu gom, nếu còn nhớ.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
  },
  card: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    padding: 16,
    gap: 12,
    ...COLLECTION.shadow,
  },
  lead: {
    fontSize: 14,
    lineHeight: 21,
    color: COLLECTION.text,
  },
  hours: {
    fontSize: 13,
    fontWeight: "700",
    color: COLLECTION.greenMid,
  },
  actionHit: {
    marginTop: 2,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBody: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 12,
    color: COLLECTION.soft,
    fontWeight: "700",
  },
  actionValue: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  item: {
    fontSize: 14,
    lineHeight: 20,
    color: COLLECTION.muted,
  },
});
