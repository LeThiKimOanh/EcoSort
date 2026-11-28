import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { useProfileContext } from "@/contexts/profile-context";
import { fetchNotifications, type NotificationItem } from "@/services/notification.service";
import { COLLECTION } from "@/styles/collection.theme";

const SEEN_KEY = "ecosort.arrival.seen";

async function readSeen() {
  try {
    const { default: AsyncStorage } = await import("@react-native-async-storage/async-storage");
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set<number>(Array.isArray(parsed) ? parsed.map(Number) : []);
  } catch {
    return new Set<number>();
  }
}

async function writeSeen(ids: Set<number>) {
  const { default: AsyncStorage } = await import("@react-native-async-storage/async-storage");
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-40)));
}

export default function CollectorArrivalAlert() {
  const router = useRouter();
  const { profile, refreshUnreadCount } = useProfileContext();
  const isCollector =
    profile?.role === "collector" && profile?.collectorStatus === "approved";
  const [item, setItem] = useState<NotificationItem | null>(null);
  const seenRef = useRef<Set<number>>(new Set());
  const readyRef = useRef(false);

  useEffect(() => {
    void readSeen().then((ids) => {
      seenRef.current = ids;
      readyRef.current = true;
    });
  }, []);

  useEffect(() => {
    if (!profile || isCollector) return;
    let active = true;

    const look = async () => {
      if (!readyRef.current) return;
      try {
        const items = await fetchNotifications({ limit: 12 });
        if (!active) return;
        const next = items.find(
          (entry) => entry.type === "collector_arrived" && !entry.read && !seenRef.current.has(entry.id),
        );
        if (!next) return;
        seenRef.current.add(next.id);
        void writeSeen(seenRef.current);
        setItem(next);
        void refreshUnreadCount();
      } catch {
        // Lần poll sau sẽ thử lại.
      }
    };

    void look();
    const timer = setInterval(() => void look(), 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [profile, isCollector, refreshUnreadCount]);

  const metadata =
    item?.metadata && typeof item.metadata === "object"
      ? (item.metadata as Record<string, unknown>)
      : null;

  const openMap = () => {
    const postId = metadata?.postId ? String(metadata.postId) : "";
    setItem(null);
    if (!postId) return;
    router.push({
      pathname: "/collection_order_status",
      params: {
        postId,
        collectorName: metadata?.collectorName ? String(metadata.collectorName) : "",
        collectorPhone: metadata?.collectorPhone ? String(metadata.collectorPhone) : "",
      },
    });
  };

  return (
    <Modal visible={!!item} transparent animationType="fade" onRequestClose={() => setItem(null)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.kicker}>Cảnh báo</Text>
          <Text style={styles.title}>{item?.title || "Người thu gom đã đến"}</Text>
          <Text style={styles.body}>
            {item?.body || "Người thu gom đã đến gần chỗ hẹn."}
          </Text>
          <Pressable style={styles.primary} onPress={openMap}>
            <Text style={styles.primaryText}>Xem trên bản đồ</Text>
          </Pressable>
          <Pressable style={styles.ghost} onPress={() => setItem(null)}>
            <Text style={styles.ghostText}>Đã hiểu</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  kicker: { color: "#B45309", fontWeight: "800", fontSize: 12 },
  title: { color: COLLECTION.greenDark, fontSize: 22, fontWeight: "800" },
  body: { color: COLLECTION.text, fontSize: 15, lineHeight: 22 },
  primary: {
    marginTop: 6,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#fff", fontWeight: "800" },
  ghost: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  ghostText: { color: COLLECTION.muted, fontWeight: "700" },
});
