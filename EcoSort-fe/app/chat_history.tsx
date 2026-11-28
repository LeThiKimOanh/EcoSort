import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLLECTION } from "@/styles/collection.theme";

export default function ChatHistoryScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Lịch sử chat</Text>
        <View style={styles.iconBtn} />
      </View>
      <View style={styles.center}>
        <Ionicons name="chatbubble-ellipses-outline" size={42} color={COLLECTION.green} />
        <Text style={styles.title}>Chưa có tin nhắn để xem lại</Text>
        <Text style={styles.note}>
          Cuộc trò chuyện giữa hai bên trong đơn này sẽ hiện tại đây. Đơn đã hoàn tất nên chỉ xem lại, không nhắn thêm.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 10,
  },
  title: { color: COLLECTION.greenDark, fontSize: 18, fontWeight: "800", textAlign: "center" },
  note: { color: COLLECTION.muted, fontSize: 14, lineHeight: 21, textAlign: "center" },
});
