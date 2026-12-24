import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import { useProfileContext } from "@/contexts/profile-context";
import { fetchNotifications, type NotificationItem } from "@/services/notification.service";

const READY_KEY = "ecosort.push.ready";
const SEEN_KEY = "ecosort.push.seen";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function readSeen() {
  try {
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set<number>(Array.isArray(parsed) ? parsed.map(Number) : []);
  } catch {
    return new Set<number>();
  }
}

async function writeSeen(ids: Set<number>) {
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-80)));
}

async function playPush(item: NotificationItem) {
  await Notifications.setNotificationChannelAsync("ecosort", {
    name: "EcoSort",
    importance: Notifications.AndroidImportance.MAX,
    sound: "default",
    vibrationPattern: [0, 280, 120, 280],
  });
  await Notifications.scheduleNotificationAsync({
    content: {
      title: item.title || "EcoSort",
      body: item.body || "Bạn có thông báo mới.",
      sound: "default",
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: Platform.OS === "android" ? { channelId: "ecosort" } : null,
  });
}

/** Hiện thông báo đẩy có tiếng cho mọi thông báo mới trong hộp thư. */
export default function NotificationSoundWatcher() {
  const { remoteLoaded, refreshUnreadCount } = useProfileContext();
  const seenRef = useRef<Set<number>>(new Set());
  const readyRef = useRef(false);
  const seededRef = useRef(false);
  const askedRef = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [seen, ready] = await Promise.all([
        readSeen(),
        AsyncStorage.getItem(READY_KEY),
      ]);
      if (!active) return;
      seenRef.current = seen;
      seededRef.current = ready === "1";
      readyRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!remoteLoaded) return;
    let active = true;

    const look = async () => {
      if (!readyRef.current) return;
      try {
        const items = await fetchNotifications({ limit: 20 });
        if (!active) return;
        if (!seededRef.current) {
          items.forEach((item) => seenRef.current.add(item.id));
          seededRef.current = true;
          await writeSeen(seenRef.current);
          await AsyncStorage.setItem(READY_KEY, "1");
          return;
        }
        const fresh = items.filter((item) => !item.read && !seenRef.current.has(item.id));
        if (!fresh.length) return;
        fresh.forEach((item) => seenRef.current.add(item.id));
        await writeSeen(seenRef.current);
        void refreshUnreadCount();
        const permission = await Notifications.getPermissionsAsync();
        let allowed = permission.status === "granted";
        if (!allowed && !askedRef.current) {
          askedRef.current = true;
          const next = await Notifications.requestPermissionsAsync();
          allowed = next.status === "granted";
        }
        if (!allowed || !active) return;
        for (const item of [...fresh].reverse()) {
          try {
            await playPush(item);
          } catch {
            // Bỏ qua nếu máy không phát được thông báo hệ thống.
          }
        }
      } catch {
        // Lần kiểm tra sau sẽ thử lại.
      }
    };

    void look();
    const timer = setInterval(() => void look(), 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [remoteLoaded, refreshUnreadCount]);

  return null;
}
