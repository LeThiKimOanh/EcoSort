import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { shareCollectorLocation } from "@/services/collection_post.service";

export const COLLECTOR_LOCATION_TASK = "ecosort-collector-location";
const STORAGE_KEY = "ecosort.collector.sharingPosts";

export type CollectorShareStatus = "off" | "on" | "denied" | "error" | "foreground";
export type CollectorShareStart = "background" | "foreground" | "denied";

type LocationTaskData = { locations?: Location.LocationObject[] };

const sources = new Map<string, string[]>();
const statusListeners = new Set<(status: CollectorShareStatus) => void>();
const idListeners = new Set<(ids: string[]) => void>();
let status: CollectorShareStatus = "off";
let watch: Location.LocationSubscription | null = null;
let starting = false;
let usingBackground = false;
let generation = 0;

if (!TaskManager.isTaskDefined(COLLECTOR_LOCATION_TASK)) {
  TaskManager.defineTask(COLLECTOR_LOCATION_TASK, async ({ data, error }) => {
    if (error) return;
    const latest = (data as LocationTaskData | undefined)?.locations?.at(-1);
    if (!latest) return;
    const ids = await readIds();
    if (!ids.length) return;
    await Promise.allSettled(
      ids.map((id) =>
        shareCollectorLocation(id, latest.coords.latitude, latest.coords.longitude),
      ),
    );
  });
}

async function readIds() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function writeIds(ids: string[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(ids)]));
}

function emit(next: CollectorShareStatus) {
  status = next;
  statusListeners.forEach((listener) => listener(next));
}

function emitIds(ids: string[]) {
  const next = [...new Set(ids)];
  idListeners.forEach((listener) => listener(next));
}

function currentIds() {
  return [...new Set([...sources.values()].flat().filter(Boolean))];
}

async function send(ids: string[], latitude: number, longitude: number) {
  const results = await Promise.allSettled(
    ids.map((id) => shareCollectorLocation(id, latitude, longitude)),
  );
  if (!currentIds().length) return;
  if (results.some((item) => item.status === "fulfilled")) {
    emit(usingBackground ? "on" : "foreground");
  } else emit("error");
}

async function stopUpdates() {
  generation += 1;
  watch?.remove();
  watch = null;
  usingBackground = false;
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(COLLECTOR_LOCATION_TASK);
    if (started) await Location.stopLocationUpdatesAsync(COLLECTOR_LOCATION_TASK);
  } catch {
    // Task chưa chạy thì không cần dừng.
  }
}

async function ensureRunning() {
  const ids = currentIds();
  emitIds(ids);
  if (!ids.length) {
    await stopUpdates();
    emit("off");
    return;
  }
  if (watch || usingBackground || starting) return;
  starting = true;
  const token = ++generation;
  try {
    const foreground = await Location.getForegroundPermissionsAsync();
    if (token !== generation || !currentIds().length) return;
    if (foreground.status !== "granted") {
      emit("denied");
      return;
    }
    const background = await Location.getBackgroundPermissionsAsync();
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    if (token !== generation || !currentIds().length) return;
    void send(currentIds(), current.coords.latitude, current.coords.longitude);

    if (background.status === "granted") {
      try {
        const already = await Location.hasStartedLocationUpdatesAsync(COLLECTOR_LOCATION_TASK);
        if (!already) {
          await Location.startLocationUpdatesAsync(COLLECTOR_LOCATION_TASK, {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 5000,
            distanceInterval: 15,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: "EcoSort đang chia sẻ vị trí",
              notificationBody: "Người dân đang xem bạn đi tới chỗ hẹn.",
              notificationColor: "#087653",
            },
          });
        }
        if (token !== generation) {
          await stopUpdates();
          return;
        }
        usingBackground = true;
        emit("on");
        return;
      } catch {
        usingBackground = false;
      }
    }

    watch = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        distanceInterval: 15,
        timeInterval: 5000,
      },
      (position) => {
        const activeIds = currentIds();
        if (!activeIds.length) return;
        void send(activeIds, position.coords.latitude, position.coords.longitude);
      },
    );
    if (token !== generation) {
      watch.remove();
      watch = null;
      return;
    }
    emit("foreground");
  } catch {
    if (token === generation) emit("error");
  } finally {
    starting = false;
  }
}

export function setCollectorShareSource(source: string, postIds: string[]) {
  const next = [...new Set(postIds.filter(Boolean))];
  if (next.length) sources.set(source, next);
  else sources.delete(source);
  void ensureRunning();
}

export async function startCollectorShare(postId: string): Promise<CollectorShareStart> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== "granted") {
    emit("denied");
    return "denied";
  }
  let backgroundGranted = false;
  try {
    const background = await Location.requestBackgroundPermissionsAsync();
    backgroundGranted = background.status === "granted";
  } catch {
    backgroundGranted = false;
  }
  const ids = await readIds();
  if (!ids.includes(postId)) ids.push(postId);
  await writeIds(ids);
  setCollectorShareSource("session", ids);
  return backgroundGranted ? "background" : "foreground";
}

export async function stopCollectorShare(postId: string) {
  const ids = (await readIds()).filter((id) => id !== postId);
  await writeIds(ids);
  setCollectorShareSource("session", ids);
}

export async function resumeCollectorShare() {
  const ids = await readIds();
  if (!ids.length) return;
  setCollectorShareSource("session", ids);
}

export function subscribeCollectorShareStatus(
  listener: (status: CollectorShareStatus) => void,
) {
  statusListeners.add(listener);
  listener(status);
  return () => {
    statusListeners.delete(listener);
  };
}

export function subscribeSharingPosts(listener: (ids: string[]) => void) {
  idListeners.add(listener);
  listener(currentIds());
  return () => {
    idListeners.delete(listener);
  };
}
