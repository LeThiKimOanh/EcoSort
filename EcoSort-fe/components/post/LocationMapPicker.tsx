import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import MapView, { type Region } from "react-native-maps";

import MapTypeToggle, { type MapKind } from "@/components/map/MapTypeToggle";
import COLORS from "../../constants/colors";

type Props = {
  /** Vị trí hiện tại của bài đăng (nếu đã có) để mở bản đồ đúng chỗ. */
  latitude: number | null;
  longitude: number | null;
  onPicked: (latitude: number, longitude: number, address: string) => void;
};

const DEFAULT_CENTER = { latitude: 16.0544, longitude: 108.2022 }; // Đà Nẵng

function formatAddress(place: Location.LocationGeocodedAddress) {
  return [place.name, place.street, place.district, place.subregion, place.city]
    .filter((part, i, arr) => !!part && arr.indexOf(part) === i)
    .join(", ");
}

/** Nút + bản đồ toàn màn hình để người dân chọn vị trí lấy hàng bằng cách kéo bản đồ dưới ghim. */
export default function LocationMapPicker({
  latitude,
  longitude,
  onPicked,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [mapKind, setMapKind] = useState<MapKind>("hybrid");
  const mapRef = useRef<MapView>(null);

  const start =
    latitude != null && longitude != null
      ? { latitude, longitude }
      : DEFAULT_CENTER;
  const centerRef = useRef(start);

  const initialRegion: Region = {
    ...start,
    latitudeDelta: 0.005,
    longitudeDelta: 0.005,
  };

  const open = () => {
    centerRef.current = start;
    setVisible(true);
  };

  const goToMyLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Cần quyền vị trí", "Hãy bật định vị để về vị trí của bạn.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      mapRef.current?.animateToRegion(
        {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        400,
      );
    } catch {
      Alert.alert("Lỗi", "Không lấy được vị trí hiện tại.");
    }
  };

  const confirm = async () => {
    const { latitude: lat, longitude: lng } = centerRef.current;
    setConfirming(true);
    let address = "";
    try {
      const results = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });
      if (results.length > 0) address = formatAddress(results[0]);
    } catch {
      // Không tra được địa chỉ vẫn cho phép dùng tọa độ đã chọn.
    }
    setConfirming(false);
    setVisible(false);
    onPicked(lat, lng, address);
  };

  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.openBtn, pressed && { opacity: 0.85 }]}
        onPress={open}
      >
        <Ionicons name="map-outline" size={18} color={COLORS.primary} />
        <Text style={styles.openText}>Chọn vị trí trên bản đồ</Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <View style={styles.header}>
            <Pressable
              onPress={() => setVisible(false)}
              hitSlop={10}
              style={styles.headerBtn}
            >
              <Ionicons name="close" size={22} color="#0F172A" />
            </Pressable>
            <Text style={styles.headerTitle}>Chọn vị trí lấy hàng</Text>
            <Pressable
              onPress={goToMyLocation}
              hitSlop={10}
              style={styles.headerBtn}
            >
              <Ionicons name="locate-outline" size={22} color="#0F172A" />
            </Pressable>
          </View>

          <View style={styles.mapWrap}>
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFill}
              mapType={mapKind}
              initialRegion={initialRegion}
              showsUserLocation
              showsMyLocationButton={false}
              toolbarEnabled={false}
              onRegionChangeComplete={(r) => {
                centerRef.current = {
                  latitude: r.latitude,
                  longitude: r.longitude,
                };
              }}
            />
            {/* Ghim cố định giữa màn hình; kéo bản đồ để chọn điểm. */}
            <View pointerEvents="none" style={styles.pinWrap}>
              <Ionicons name="location" size={44} color="#10B981" />
              <View style={styles.pinShadow} />
            </View>
            <View pointerEvents="none" style={styles.hint}>
              <Text style={styles.hintText}>
                Kéo bản đồ để đặt ghim đúng nhà bạn
              </Text>
            </View>
            <MapTypeToggle value={mapKind} onChange={setMapKind} bottom={16} />
          </View>

          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.confirmBtn,
                pressed && { opacity: 0.9 },
              ]}
              onPress={confirm}
              disabled={confirming}
            >
              {confirming ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmText}>Xác nhận vị trí này</Text>
              )}
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.cardBg,
  },
  openText: { color: COLORS.primary, fontWeight: "700", fontSize: 15 },

  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  mapWrap: { flex: 1 },
  pinWrap: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -22,
    marginTop: -44,
    alignItems: "center",
  },
  pinShadow: {
    width: 10,
    height: 4,
    borderRadius: 5,
    backgroundColor: "rgba(0,0,0,0.25)",
    marginTop: -4,
  },
  hint: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    backgroundColor: "rgba(15,23,42,0.75)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  hintText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#fff",
  },
  confirmBtn: {
    backgroundColor: "#10B981",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  confirmText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
