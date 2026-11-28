import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLLECTION } from "@/styles/collection.theme";
import { getCollectionPostById } from "@/services/collection_post.service";
import { useProfileContext } from "@/contexts/profile-context";

export default function CollectionReceiptScreen() {
  const router = useRouter();
  const { profile } = useProfileContext();
  const params = useLocalSearchParams<{ postId?: string | string[] }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;
  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<any>(null);
  const scale = useRef(new Animated.Value(0.3)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, scale]);

  useEffect(() => {
    if (!postId) {
      setLoading(false);
      return;
    }
    let active = true;
    getCollectionPostById(postId)
      .then((data) => {
        if (active) setPost(data);
      })
      .catch(() => {
        if (active) Alert.alert("Lỗi", "Không tải được biên lai.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const when = post?.resident_confirmed_at || post?.collector_completed_at || post?.updated_at;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Biên lai</Text>
        <View style={styles.iconBtn} />
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLLECTION.green} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Animated.View style={[styles.hero, { opacity: fade, transform: [{ scale }] }]}>
            <View style={styles.badge}>
              <Ionicons name="checkmark" size={42} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>Giao dịch thành công</Text>
            <Text style={styles.heroSub}>Hai bên đã hoàn tất thu gom</Text>
          </Animated.View>

          <View style={styles.receipt}>
            <Text style={styles.receiptTitle}>{post?.title || "Đơn thu gom"}</Text>
            <Row label="Người dân" value={profile?.fullName || "Bạn"} />
            <Row label="Loại phế liệu" value={post?.waste_type || "—"} />
            <Row
              label="Khối lượng ghi trên đơn"
              value={
                post?.quantity_value != null
                  ? `${post.quantity_value} ${post.quantity_unit || ""}`
                  : "—"
              }
            />
            <Row label="Địa chỉ" value={post?.address || "—"} />
            <Row label="Số điện thoại" value={post?.contact_phone || "—"} />
            <Row
              label="Thời điểm"
              value={when ? new Date(when).toLocaleString("vi-VN") : "—"}
            />
            <View style={styles.dash} />
            <Text style={styles.later}>
              Chi tiết số cân, đơn giá và tổng tiền sẽ hiện tại đây khi quy trình giao dịch được lưu. Phần đánh giá người thu gom sẽ thêm sau.
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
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
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  content: { padding: 16, gap: 16, paddingBottom: 36 },
  hero: { alignItems: "center", gap: 8, paddingTop: 12 },
  badge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { color: COLLECTION.greenDark, fontSize: 22, fontWeight: "800" },
  heroSub: { color: COLLECTION.muted, fontSize: 14 },
  receipt: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    gap: 10,
  },
  receiptTitle: { color: COLLECTION.text, fontWeight: "800", fontSize: 16 },
  row: { gap: 2 },
  rowLabel: { color: COLLECTION.muted, fontSize: 12 },
  rowValue: { color: COLLECTION.text, fontWeight: "700" },
  dash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: COLLECTION.border,
    marginTop: 4,
  },
  later: { color: COLLECTION.muted, fontSize: 13, lineHeight: 18 },
});
