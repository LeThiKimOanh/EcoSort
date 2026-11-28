import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import MapView, { Circle, Polygon, type Region } from "react-native-maps";

import MapTypeToggle, { type MapKind } from "@/components/map/MapTypeToggle";
import { COLLECTION } from "@/styles/collection.theme";
import {
  deltaForRadius,
  findProvinceAt,
  findProvinceById,
  regionForProvince,
  sortedProvinces,
} from "@/utils/vn-province";

export type ServiceAreaPick = {
  description: string;
  latitude: number;
  longitude: number;
  diameterKm: number;
};

type Props = {
  onPicked: (pick: ServiceAreaPick) => void;
};

const RADIUS_OPTIONS = [0.5, 1, 3, 5, 10, 30];
const DEFAULT_DIAMETER_KM = 5;

function radiusLabel(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km} km`;
}

/** Số trên nút là đường kính. Vòng tròn trên bản đồ dùng một nửa số đó. */
function radiusFromDiameter(diameterKm: number) {
  return diameterKm / 2;
}
const DEFAULT_CENTER = { latitude: 16.0544, longitude: 108.2022 };

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function cleanPlace(value?: string | null) {
  const text = value?.trim().replace(/\s+/g, " ") ?? "";
  if (!text || text.length > 80) return "";
  if (/^[\d\s.,/-]+$/.test(text)) return "";
  const folded = fold(text);
  if (
    folded.includes("unnamed") ||
    folded.includes("chua dat ten") ||
    folded === "vietnam" ||
    folded === "viet nam"
  ) {
    return "";
  }
  return text;
}

function pushArea(parts: string[], value: string | null | undefined, skip: string[]) {
  const text = cleanPlace(value);
  if (!text) return;
  const key = fold(text);
  if (key.includes("duong ") || key.startsWith("duong") || key.includes("street")) return;
  const blocked = [...parts, ...skip].some((part) => fold(part) === key);
  if (!blocked) parts.push(text);
}

function joinVi(items: string[]) {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} và ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} và ${items[items.length - 1]}`;
}

function ringPoints(latitude: number, longitude: number, diameterKm: number) {
  const radiusKm = diameterKm / 2;
  const dLat = (radiusKm * 0.72) / 111;
  const dLng = dLat / Math.max(Math.cos((latitude * Math.PI) / 180), 0.2);
  return [
    { latitude, longitude },
    { latitude: latitude + dLat, longitude },
    { latitude: latitude - dLat, longitude },
    { latitude, longitude: longitude + dLng },
    { latitude, longitude: longitude - dLng },
  ];
}

function collectAdmin(places: Location.LocationGeocodedAddress[], provinceName: string) {
  const wards: string[] = [];
  const districts: string[] = [];
  for (const place of places) {
    pushArea(districts, place.subregion, [provinceName]);
    pushArea(districts, place.city, [provinceName, ...districts]);
    pushArea(wards, place.district, [provinceName, ...districts, ...wards]);
  }
  return { wards, districts };
}

function different(value: string | null | undefined, ...others: string[]) {
  const text = cleanPlace(value);
  if (!text) return "";
  if (others.some((item) => item && fold(item) === fold(text))) return "";
  return text;
}

function describeArea(
  places: Location.LocationGeocodedAddress[],
  diameterKm: number,
  provinceName: string,
) {
  const range = radiusLabel(diameterKm);
  const center = places[0];
  const { wards, districts } = collectAdmin(places, provinceName);
  const ward = different(center?.district, provinceName);
  const district =
    different(center?.subregion, provinceName, ward) ||
    different(center?.city, provinceName, ward);
  const street = different(center?.street, provinceName, ward, district);
  const landmark = different(center?.name, provinceName, ward, district, street);
  const houseNo = center?.streetNumber?.trim() ?? "";
  const streetText =
    houseNo && street && diameterKm <= 0.5 ? `số ${houseNo} ${street}` : street;

  const districtList = districts
    .filter((item) => fold(item) !== fold(provinceName))
    .slice(0, 2);
  const wardList = wards
    .filter(
      (item) =>
        fold(item) !== fold(provinceName) &&
        !districtList.some((districtName) => fold(districtName) === fold(item)),
    )
    .slice(0, diameterKm <= 3 ? 3 : 2);

  let parts: string[] = [];
  if (diameterKm <= 0.5) {
    parts = [landmark, streetText, ward, district, provinceName];
  } else if (diameterKm <= 1) {
    parts = [street || landmark, ward, district, provinceName];
  } else if (diameterKm <= 5) {
    parts = [joinVi(wardList.length ? wardList : ward ? [ward] : []), district || joinVi(districtList), provinceName];
  } else if (diameterKm <= 10) {
    parts = [joinVi(districtList.length ? districtList : district ? [district] : []), provinceName];
  } else {
    parts = [provinceName];
  }

  const unique: string[] = [];
  for (const part of parts) {
    const text = part?.trim();
    if (!text || unique.some((item) => fold(item) === fold(text))) continue;
    unique.push(text);
  }
  if (unique.length === 0) return `Đường kính ${range} quanh vị trí đã chọn`;
  const lead = diameterKm <= 1 ? "quanh" : "qua";
  return `Đường kính ${range} ${lead} ${unique.join(", ")}`;
}

/** Bản đồ vệ tinh để chọn vùng phục vụ: mặc định đường kính 5 km quanh vị trí hiện tại. */
export default function ServiceAreaMapPicker({ onPicked }: Props) {
  const mapRef = useRef<MapView>(null);
  const centerRef = useRef(DEFAULT_CENTER);
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === "ios" ? 54 : 28);
  const provinces = useMemo(() => sortedProvinces(), []);

  const [visible, setVisible] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [openId, setOpenId] = useState(0);
  const [initialRegion, setInitialRegion] = useState<Region | null>(null);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [latDelta, setLatDelta] = useState(
    deltaForRadius(radiusFromDiameter(DEFAULT_DIAMETER_KM)),
  );
  const [radiusKm, setRadiusKm] = useState(DEFAULT_DIAMETER_KM);
  const [spanOpen, setSpanOpen] = useState(false);
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<MapKind>("hybrid");
  const [listOpen, setListOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);

  const province = findProvinceById(provinceId);
  const showCircle = latDelta * 111 <= radiusFromDiameter(radiusKm) * 6;

  const filtered = useMemo(() => {
    const needle = fold(query.trim());
    if (!needle) return provinces;
    return provinces.filter((item) => fold(item.name).includes(needle));
  }, [provinces, query]);

  const open = async () => {
    setVisible(true);
    setPreparing(true);
    setListOpen(false);
    setSpanOpen(false);
    setQuery("");
    setRadiusKm(DEFAULT_DIAMETER_KM);
    setMapKind("hybrid");

    let next = DEFAULT_CENTER;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      } else {
        Alert.alert(
          "Chưa có vị trí",
          "Hãy bật định vị hoặc chọn tỉnh thành trên bản đồ.",
        );
      }
    } catch {
      Alert.alert(
        "Chưa có vị trí",
        "Không lấy được vị trí hiện tại. Bạn vẫn có thể chọn tỉnh thành.",
      );
    }

    const delta = deltaForRadius(radiusFromDiameter(DEFAULT_DIAMETER_KM));
    const region: Region = {
      ...next,
      latitudeDelta: delta,
      longitudeDelta: delta,
    };
    centerRef.current = next;
    setCenter(next);
    setLatDelta(delta);
    setInitialRegion(region);
    setProvinceId(findProvinceAt(next.latitude, next.longitude)?.id ?? null);
    setOpenId((value) => value + 1);
    setPreparing(false);
  };

  const focusProvince = (id: string) => {
    const next = findProvinceById(id);
    if (!next) return;
    const region = regionForProvince(next);
    setProvinceId(id);
    setListOpen(false);
    setQuery("");
    centerRef.current = {
      latitude: region.latitude,
      longitude: region.longitude,
    };
    setCenter(centerRef.current);
    setLatDelta(region.latitudeDelta);
    mapRef.current?.animateToRegion(region, 550);
  };

  const goToMyLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Cần quyền vị trí", "Hãy bật định vị để về vị trí của bạn.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      const delta = deltaForRadius(radiusFromDiameter(radiusKm));
      centerRef.current = next;
      setCenter(next);
      setLatDelta(delta);
      setProvinceId(findProvinceAt(next.latitude, next.longitude)?.id ?? provinceId);
      mapRef.current?.animateToRegion(
        { ...next, latitudeDelta: delta, longitudeDelta: delta },
        450,
      );
    } catch {
      Alert.alert("Lỗi", "Không lấy được vị trí hiện tại.");
    }
  };

  const changeRadius = (km: number) => {
    setRadiusKm(km);
    if (latDelta * 111 > radiusFromDiameter(km) * 6) return;
    const delta = deltaForRadius(radiusFromDiameter(km));
    setLatDelta(delta);
    mapRef.current?.animateToRegion(
      {
        ...centerRef.current,
        latitudeDelta: delta,
        longitudeDelta: delta,
      },
      280,
    );
  };

  const confirm = async () => {
    let { latitude, longitude } = centerRef.current;
    try {
      const camera = await mapRef.current?.getCamera();
      if (
        camera?.center &&
        Number.isFinite(camera.center.latitude) &&
        Number.isFinite(camera.center.longitude)
      ) {
        latitude = camera.center.latitude;
        longitude = camera.center.longitude;
      }
    } catch {
      // Giữ tâm của lần kéo bản đồ gần nhất.
    }
    centerRef.current = { latitude, longitude };
    setCenter(centerRef.current);
    setConfirming(true);
    const here = findProvinceAt(latitude, longitude);
    const provinceName = here?.name || province?.name || "";
    const settled = await Promise.all(
      ringPoints(latitude, longitude, radiusKm).map(async (point) => {
        try {
          const results = await Location.reverseGeocodeAsync(point);
          return results[0];
        } catch {
          return undefined;
        }
      }),
    );
    const places = settled.filter(
      (place): place is Location.LocationGeocodedAddress => place != null,
    );
    setConfirming(false);
    setVisible(false);
    onPicked({
      description: describeArea(places, radiusKm, provinceName),
      latitude,
      longitude,
      diameterKm: radiusKm,
    });
  };

  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.openBtn, pressed && { opacity: 0.88 }]}
        onPress={() => void open()}
      >
        <Ionicons name="map" size={18} color="#fff" />
        <Text style={styles.openText}>Chọn khu vực trên bản đồ</Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
          <View style={[styles.topChrome, { paddingTop: topPad }]}>
          <View style={styles.header}>
            <Pressable
              onPress={() => setVisible(false)}
              hitSlop={10}
              style={styles.headerBtn}
            >
              <Ionicons name="close" size={22} color="#0F172A" />
            </Pressable>
            <Text style={styles.headerTitle}>Chọn khu vực thu gom</Text>
            <Pressable
              onPress={() => void goToMyLocation()}
              hitSlop={10}
              style={styles.headerBtn}
            >
              <Ionicons name="locate-outline" size={22} color="#0F172A" />
            </Pressable>
          </View>

          <Pressable
            style={styles.provinceBtn}
            onPress={() => setListOpen(true)}
          >
            <Ionicons name="business-outline" size={16} color={COLLECTION.green} />
            <Text style={styles.provinceLabel}>Tỉnh thành</Text>
            <Text style={styles.provinceValue} numberOfLines={1}>
              {province?.name || "Chọn tỉnh thành"}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#64748B" />
          </Pressable>
          </View>

          <View style={styles.mapWrap}>
            {preparing || !initialRegion ? (
              <View style={styles.loading}>
                <ActivityIndicator color={COLLECTION.green} />
                <Text style={styles.loadingText}>Đang lấy vị trí của bạn...</Text>
              </View>
            ) : (
              <MapView
                key={openId}
                ref={mapRef}
                style={StyleSheet.absoluteFill}
                mapType={mapKind}
                initialRegion={initialRegion}
                showsUserLocation
                showsMyLocationButton={false}
                toolbarEnabled={false}
                onRegionChange={(region) => {
                  centerRef.current = {
                    latitude: region.latitude,
                    longitude: region.longitude,
                  };
                }}
                onRegionChangeComplete={(region) => {
                  const next = {
                    latitude: region.latitude,
                    longitude: region.longitude,
                  };
                  centerRef.current = next;
                  setCenter(next);
                  setLatDelta(region.latitudeDelta);
                }}
              >
                {province?.rings.map((ring, index) => (
                  <Polygon
                    key={`${province.id}-${index}`}
                    coordinates={ring.map(([lng, lat]) => ({
                      latitude: lat,
                      longitude: lng,
                    }))}
                    strokeColor={COLLECTION.green}
                    strokeWidth={2}
                    lineDashPattern={[10, 7]}
                    fillColor="rgba(8,118,83,0.05)"
                  />
                ))}
                {showCircle ? (
                  <Circle
                    center={center}
                    radius={radiusFromDiameter(radiusKm) * 1000}
                    strokeColor={COLLECTION.green}
                    strokeWidth={2}
                    fillColor="rgba(8,118,83,0.16)"
                  />
                ) : null}
              </MapView>
            )}

            {!preparing && initialRegion ? (
              <>
                <View pointerEvents="none" style={styles.centerDot} />
                <View pointerEvents="none" style={styles.hint}>
                  <Text style={styles.hintText}>
                    {showCircle
                      ? "Kéo bản đồ để đặt tâm vùng thu gom"
                      : "Phóng to để hiện vòng phạm vi thu gom"}
                  </Text>
                </View>
                <MapTypeToggle value={mapKind} onChange={setMapKind} bottom={16} />
              </>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Pressable
              style={styles.spanBtn}
              onPress={() => setSpanOpen((open) => !open)}
            >
              <Text style={styles.spanLabel}>Đường kính</Text>
              <Text style={styles.spanValue}>{radiusLabel(radiusKm)}</Text>
              <Ionicons
                name={spanOpen ? "chevron-up" : "chevron-down"}
                size={16}
                color="#64748B"
              />
            </Pressable>
            {spanOpen ? (
              <View style={styles.spanMenu}>
                {RADIUS_OPTIONS.map((km) => {
                  const active = km === radiusKm;
                  return (
                    <Pressable
                      key={km}
                      style={[styles.spanItem, active && styles.spanItemActive]}
                      onPress={() => {
                        changeRadius(km);
                        setSpanOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.spanItemText,
                          active && styles.spanItemTextActive,
                        ]}
                      >
                        {radiusLabel(km)}
                      </Text>
                      {active ? (
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={COLLECTION.green}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                styles.confirmBtn,
                pressed && { opacity: 0.9 },
              ]}
              onPress={() => void confirm()}
              disabled={confirming || preparing}
            >
              {confirming ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmText}>Chọn khu vực này</Text>
              )}
            </Pressable>
          </View>
        </SafeAreaView>

        <Modal
          visible={listOpen}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setListOpen(false)}
        >
          <SafeAreaView style={styles.listSheet} edges={["bottom"]}>
            <View style={[styles.listHead, { paddingTop: topPad }]}>
              <Text style={styles.listTitle}>Chọn tỉnh thành</Text>
              <Pressable onPress={() => setListOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </Pressable>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Tìm tỉnh, thành phố..."
              placeholderTextColor="#94A3B8"
              style={styles.search}
            />
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const active = item.id === provinceId;
                return (
                  <Pressable
                    style={[styles.provinceRow, active && styles.provinceRowActive]}
                    onPress={() => focusProvince(item.id)}
                  >
                    <Text
                      style={[
                        styles.provinceRowText,
                        active && styles.provinceRowTextActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {active ? (
                      <Ionicons name="checkmark" size={18} color={COLLECTION.green} />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </Modal>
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
    backgroundColor: COLLECTION.green,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  openText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  safe: { flex: 1, backgroundColor: "#fff" },
  topChrome: {
    backgroundColor: "#fff",
    zIndex: 20,
    elevation: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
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
  provinceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAF9",
  },
  provinceLabel: { color: "#64748B", fontSize: 13, fontWeight: "600" },
  provinceValue: {
    flex: 1,
    textAlign: "right",
    color: COLLECTION.greenDark,
    fontSize: 15,
    fontWeight: "700",
  },
  mapWrap: { flex: 1, backgroundColor: "#E8F2EC" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  loadingText: { color: "#64748B", fontSize: 13 },
  centerDot: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 12,
    height: 12,
    marginLeft: -6,
    marginTop: -6,
    borderRadius: 6,
    backgroundColor: COLLECTION.green,
    borderWidth: 2,
    borderColor: "#fff",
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
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#fff",
    gap: 10,
  },
  spanBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#F8FAF9",
  },
  spanLabel: { color: "#64748B", fontSize: 13, fontWeight: "600" },
  spanValue: {
    flex: 1,
    textAlign: "right",
    color: COLLECTION.greenDark,
    fontSize: 15,
    fontWeight: "700",
  },
  spanMenu: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    overflow: "hidden",
  },
  spanItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: "#fff",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  spanItemActive: { backgroundColor: "#F3F8F4" },
  spanItemText: { fontSize: 15, color: "#0F172A" },
  spanItemTextActive: { color: COLLECTION.green, fontWeight: "700" },
  confirmBtn: {
    backgroundColor: COLLECTION.green,
    borderRadius: 14,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  listSheet: {
    flex: 1,
    backgroundColor: "#fff",
  },
  listHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  listTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#0F172A",
  },
  provinceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  provinceRowActive: { backgroundColor: "#F3F8F4" },
  provinceRowText: { fontSize: 16, color: "#0F172A" },
  provinceRowTextActive: { color: COLLECTION.green, fontWeight: "700" },
});
