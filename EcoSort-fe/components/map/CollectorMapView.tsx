import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import MapView, { Circle, Marker, type Region } from "react-native-maps";

import {
  postCoordinate,
  type CollectorMapViewProps,
  type LatLng,
} from "./collector-map.types";

const DEFAULT_CENTER: LatLng = { latitude: 16.0544, longitude: 108.2022 }; // Đà Nẵng

/** Quá số này thì bỏ hiệu ứng nhấp nháy để bản đồ không bị giật trên máy yếu. */
const MAX_ANIMATED_MARKERS = 30;

const GREEN = "#10B981";
const AMBER = "#F59E0B";
const DOT_SIZE = 18;
const RING_SIZE = 64;

/** Độ rộng khung nhìn (độ) đủ bao bán kính `km` quanh một điểm. */
function deltaForRadius(km: number) {
  return Math.max((km / 111) * 2.4, 0.01);
}

type PulseDotProps = {
  pulse: Animated.Value;
  selected: boolean;
  animate: boolean;
};

/** Chấm tròn có vòng sóng lan ra (một animation dùng chung cho mọi chấm). */
const PulseDot = memo(function PulseDot({
  pulse,
  selected,
  animate,
}: PulseDotProps) {
  const color = selected ? AMBER : GREEN;
  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.55, 0.15, 0],
  });

  return (
    <View style={styles.dotWrap}>
      {animate ? (
        <Animated.View
          style={[
            styles.ring,
            {
              backgroundColor: color,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      ) : (
        <View
          style={[
            styles.ring,
            { backgroundColor: color, opacity: 0.2, transform: [{ scale: 0.4 }] },
          ]}
        />
      )}
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
});

export default function CollectorMapView({
  posts,
  userLocation,
  radiusKm,
  selectedId,
  onSelect,
  fitSignal,
  mapType = "standard",
}: CollectorMapViewProps) {
  const mapRef = useRef<MapView>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  const markers = useMemo(
    () =>
      posts
        .map((post) => ({ post, coord: postCoordinate(post) }))
        .filter(
          (m): m is { post: (typeof posts)[number]; coord: LatLng } =>
            m.coord !== null,
        ),
    [posts],
  );

  const animate = markers.length > 0 && markers.length <= MAX_ANIMATED_MARKERS;

  // Một vòng lặp duy nhất điều khiển hiệu ứng của tất cả các chấm.
  useEffect(() => {
    if (!animate) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, pulse]);

  // Marker tùy biến cần "tracksViewChanges" để chụp lại hình khi animate.
  // Khi không animate, chỉ bật ngắn lúc đầu rồi tắt để tiết kiệm hiệu năng.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    const t = setTimeout(() => setSettled(true), 800);
    return () => clearTimeout(t);
  }, [markers.length, selectedId]);
  const tracksViewChanges = animate || !settled;

  const initialRegion: Region = useMemo(() => {
    const center = userLocation ?? DEFAULT_CENTER;
    const delta = deltaForRadius(radiusKm);
    return {
      ...center,
      latitudeDelta: delta,
      longitudeDelta: delta,
    };
    // Chỉ dùng làm vùng ban đầu; việc căn lại do fitSignal điều khiển.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Căn lại khung nhìn khi người dùng bấm "định vị", đổi bán kính hoặc dữ liệu mới về.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords: LatLng[] = markers.map((m) => m.coord);
    if (userLocation) coords.push(userLocation);

    if (coords.length >= 2) {
      map.fitToCoordinates(coords, {
        edgePadding: { top: 120, right: 60, bottom: 120, left: 60 },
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

      {markers.map(({ post, coord }) => {
        const selected = post.id === selectedId;
        return (
          <Marker
            key={post.id}
            coordinate={coord}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={tracksViewChanges}
            zIndex={selected ? 10 : 1}
            onPress={(e) => {
              e.stopPropagation?.();
              onSelect(post.id);
            }}
          >
            <PulseDot pulse={pulse} selected={selected} animate={animate} />
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  dotWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
