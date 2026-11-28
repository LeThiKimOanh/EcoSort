import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline, type Region } from "react-native-maps";

import MapTypeToggle, { type MapKind } from "@/components/map/MapTypeToggle";

type Point = { latitude: number; longitude: number };

type CollectionLiveMapProps = {
  pickup: Point | null;
  collector: Point | null;
};

function regionFor(points: Point[]): Region {
  const first = points[0];
  if (points.length === 1) {
    return {
      latitude: first.latitude,
      longitude: first.longitude,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    };
  }
  const lats = points.map((point) => point.latitude);
  const lngs = points.map((point) => point.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.012, (maxLat - minLat) * 1.7),
    longitudeDelta: Math.max(0.012, (maxLng - minLng) * 1.7),
  };
}

function movedEnough(from: Point | null, to: Point) {
  if (!from) return true;
  const lat = (from.latitude - to.latitude) * 111_000;
  const lng =
    (from.longitude - to.longitude) * 111_000 * Math.cos((to.latitude * Math.PI) / 180);
  return Math.hypot(lat, lng) > 80;
}

export default function CollectionLiveMap({ pickup, collector }: CollectionLiveMapProps) {
  const mapRef = useRef<MapView>(null);
  const routedFrom = useRef<Point | null>(null);
  const requestId = useRef(0);
  const [route, setRoute] = useState<Point[]>([]);
  const [mapKind, setMapKind] = useState<MapKind>("hybrid");

  useEffect(() => {
    if (!pickup || !collector) {
      requestId.current += 1;
      setRoute([]);
      routedFrom.current = null;
      return;
    }
    if (!movedEnough(routedFrom.current, collector)) return;
    const from = collector;
    const target = pickup;
    const id = ++requestId.current;
    routedFrom.current = from;
    setRoute([from, target]);
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${from.longitude},${from.latitude};${target.longitude},${target.latitude}` +
      `?overview=full&geometries=geojson`;
    fetch(url)
      .then((response) => response.json())
      .then((body) => {
        if (id !== requestId.current) return;
        const coords = body?.routes?.[0]?.geometry?.coordinates;
        if (!Array.isArray(coords) || !coords.length) return;
        const next = coords
          .map((pair: unknown) => {
            if (!Array.isArray(pair) || pair.length < 2) return null;
            const longitude = Number(pair[0]);
            const latitude = Number(pair[1]);
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
            return { latitude, longitude };
          })
          .filter((point: Point | null): point is Point => !!point);
        if (next.length > 1) setRoute(next);
      })
      .catch(() => undefined);
  }, [pickup?.latitude, pickup?.longitude, collector?.latitude, collector?.longitude]);

  useEffect(() => {
    const frame = route.length ? route : [pickup, collector].filter((point): point is Point => !!point);
    if (!frame.length || !mapRef.current) return;
    mapRef.current.animateToRegion(regionFor(frame), 500);
  }, [pickup?.latitude, pickup?.longitude, collector?.latitude, collector?.longitude, route]);

  const points = [pickup, collector].filter((point): point is Point => !!point);
  if (!points.length) return null;

  return (
    <View style={styles.wrap} collapsable={false}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={regionFor(points)}
        mapType={mapKind}
        rotateEnabled={false}
        pitchEnabled={false}
        loadingEnabled
      >
        {route.length > 1 ? (
          <>
            <Polyline coordinates={route} strokeColor="#ffffff" strokeWidth={8} />
            <Polyline coordinates={route} strokeColor="#16A34A" strokeWidth={4} />
          </>
        ) : null}
        {pickup ? (
          <Marker coordinate={pickup} title="Chỗ hẹn" pinColor="#087653" />
        ) : null}
        {collector ? (
          <Marker coordinate={collector} title="Người thu gom" pinColor="#C2410C" />
        ) : null}
      </MapView>
      <MapTypeToggle value={mapKind} onChange={setMapKind} bottom={10} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 280,
    borderRadius: 16,
    backgroundColor: "#D7E6DC",
  },
  map: { width: "100%", height: 280, borderRadius: 16 },
});
