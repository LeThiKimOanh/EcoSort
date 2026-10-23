import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Circle, Marker, type Region } from "react-native-maps";

import type { LatLng } from "./collector-map.types";
import {
  pointCoordinate,
  pointMeta,
  type CollectionPoint,
  type PointsMapViewProps,
} from "./points-map.types";

const DEFAULT_CENTER: LatLng = { latitude: 16.0544, longitude: 108.2022 }; // Đà Nẵng
const AMBER = "#F59E0B";
const PURPLE = "#7C3AED";
const RING_SIZE = 50;

/** Quá số này thì bỏ hiệu ứng nhấp nháy để bản đồ không bị rối/giật khi có quá nhiều điểm. */
const MAX_ANIMATED_MARKERS = 30;

function deltaForRadius(km: number) {
  return Math.max((km / 111) * 2.4, 0.01);
}

const PointPin = memo(function PointPin({
  point,
  selected,
  pulse,
  animate,
}: {
  point: CollectionPoint;
  selected: boolean;
  pulse: Animated.Value;
  animate: boolean;
}) {
  const meta = pointMeta(point.point_type);
  const size = selected ? 42 : 34;

  // Vòng nháy nhẹ: chỉ nở từ sát biểu tượng ra thêm một chút rồi mờ dần.
  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.32, 0],
  });

  return (
    <View style={styles.pinWrap}>
      {animate && (
        <Animated.View
          style={[
            styles.ring,
            {
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      )}
      <View
        style={[
          styles.pin,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: PURPLE,
            borderColor: selected ? AMBER : "#FFFFFF",
          },
        ]}
      >
        <Ionicons name={meta.icon} size={selected ? 21 : 17} color="#FFFFFF" />
      </View>
    </View>
  );
});

/** Bản đồ điểm thu gom cố định: chấm tròn tím có biểu tượng theo loại điểm, nhấp nháy nhẹ. */
export default function PointsMapView({
  points,
  userLocation,
  radiusKm,
  selectedId,
  onSelect,
  fitSignal,
  mapType = "standard",
}: PointsMapViewProps) {
  const mapRef = useRef<MapView>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  const markers = useMemo(
    () =>
      points
        .map((point) => ({ point, coord: pointCoordinate(point) }))
        .filter(
          (m): m is { point: CollectionPoint; coord: LatLng } =>
            m.coord !== null,
        ),
    [points],
  );

  const animate = markers.length > 0 && markers.length <= MAX_ANIMATED_MARKERS;

  // Một vòng lặp duy nhất điều khiển hiệu ứng của tất cả các điểm.
  useEffect(() => {
    if (!animate) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, pulse]);

  // Marker tùy biến cần tracksViewChanges để chụp lại hình khi animate;
  // khi không animate chỉ bật ngắn lúc đầu (biểu tượng nạp xong) rồi tắt.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    const t = setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(t);
  }, [markers.length, selectedId]);
  const tracksViewChanges = animate || !settled;

  const initialRegion: Region = useMemo(() => {
    const center = userLocation ?? DEFAULT_CENTER;
    const delta = deltaForRadius(radiusKm);
    return { ...center, latitudeDelta: delta, longitudeDelta: delta };
    // Chỉ dùng làm vùng ban đầu; việc căn lại do fitSignal điều khiển.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords: LatLng[] = markers.map((m) => m.coord);
    if (userLocation) coords.push(userLocation);

    if (coords.length >= 2) {
      map.fitToCoordinates(coords, {
        edgePadding: { top: 130, right: 60, bottom: 130, left: 60 },
        animated: true,
      });
    } else if (coords.length === 1) {
      const delta = deltaForRadius(radiusKm);
      map.animateToRegion(
        { ...coords[0], latitudeDelta: delta, longitudeDelta: delta },
        350,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal, markers.length, radiusKm]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      mapType={mapType}
      showsUserLocation
      showsMyLocationButton={false}
      toolbarEnabled={false}
      onPress={() => onSelect(null)}
    >
      {userLocation && (
        <Circle
          center={userLocation}
          radius={radiusKm * 1000}
          strokeColor="rgba(16,185,129,0.7)"
          fillColor="rgba(16,185,129,0.08)"
          strokeWidth={2}
        />
      )}

      {markers.map(({ point, coord }) => {
        const selected = point.id === selectedId;
        return (
          <Marker
            key={point.id}
            coordinate={coord}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={tracksViewChanges}
            zIndex={selected ? 10 : 1}
            onPress={(e) => {
              e.stopPropagation?.();
              onSelect(point.id);
            }}
          >
            <PointPin
              point={point}
              selected={selected}
              pulse={pulse}
              animate={animate}
            />
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pinWrap: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    backgroundColor: PURPLE,
  },
  pin: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
