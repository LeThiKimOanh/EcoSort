import {
  Alert,
  Linking,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useState } from "react";
import MapView, { Marker } from "react-native-maps";
import { MapPin, Navigation, Share2 } from "lucide-react-native";

import MapTypeToggle, { type MapKind } from "@/components/map/MapTypeToggle";

type CollectionPostLocationMapProps = {
  coordinate: {
    latitude: number;
    longitude: number;
  } | null;
  address: string;
  loading: boolean;
  error: string;
};

export default function CollectionPostLocationMap({
  coordinate,
  address,
  loading,
  error,
}: CollectionPostLocationMapProps) {
  const [mapKind, setMapKind] = useState<MapKind>("hybrid");
  const openDirections = async () => {
    const destination = coordinate
      ? `${coordinate.latitude},${coordinate.longitude}`
      : address;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`;

    try {
      await Linking.openURL(url);
    } catch (openError) {
      console.error("OPEN COLLECTION POST DIRECTIONS ERROR:", openError);
      Alert.alert("Không thể mở bản đồ", "Vui lòng thử lại sau.");
    }
  };

  const shareAddress = async () => {
    try {
      await Share.share({ message: address });
    } catch (shareError) {
      console.error("SHARE COLLECTION POST ADDRESS ERROR:", shareError);
      Alert.alert("Không thể chia sẻ địa chỉ", "Vui lòng thử lại sau.");
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.mapFrame}>
        {coordinate ? (
          <MapView
            style={StyleSheet.absoluteFill}
            mapType={mapKind}
            initialRegion={{
              ...coordinate,
              latitudeDelta: 0.008,
              longitudeDelta: 0.008,
            }}
            toolbarEnabled={false}
            accessibilityLabel={`Bản đồ địa điểm: ${address}`}
          >
            <Marker
              coordinate={coordinate}
              title="Địa điểm thu gom"
              description={address}
              pinColor="#E85D3F"
            />
          </MapView>
        ) : (
          <View style={styles.mapPlaceholder}>
            <MapPin size={34} color="#258052" />
            <Text style={styles.placeholderTitle}>
              {loading
                ? "Đang xác định vị trí..."
                : "Chưa hiển thị được bản đồ"}
            </Text>
            {!!error && <Text style={styles.placeholderError}>{error}</Text>}
          </View>
        )}
        <View pointerEvents="none" style={styles.mapBadge}>
          <MapPin size={14} color="#FFFFFF" />
          <Text style={styles.mapBadgeText}>ĐIỂM THU GOM</Text>
        </View>
        {coordinate ? (
          <MapTypeToggle value={mapKind} onChange={setMapKind} bottom={10} />
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={styles.addressDetails}>
          <Text style={styles.addressTitle}>Địa điểm thu gom</Text>
          <Text style={styles.address} selectable>
            {address}
          </Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={shareAddress}
            accessibilityRole="button"
            accessibilityLabel="Chia sẻ địa chỉ thu gom"
          >
            <Share2 size={19} color="#173D2B" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={openDirections}
            accessibilityRole="button"
            accessibilityLabel="Chỉ đường đến địa điểm thu gom"
          >
            <Text style={styles.directionsText}>Chỉ đường</Text>
            <Navigation size={17} color="#173D2B" fill="#173D2B" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: "#253A2E",
    backgroundColor: "#F7F1DC",
  },
  mapFrame: {
    height: 228,
    overflow: "hidden",
    backgroundColor: "#E8F0E4",
  },
  mapBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#173D2B",
  },
  mapBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  placeholderTitle: {
    color: "#173D2B",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center",
  },
  placeholderError: {
    color: "#8A514A",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
    textAlign: "center",
  },
  footer: {
    padding: 12,
    gap: 10,
  },
  addressDetails: {
    gap: 3,
  },
  addressTitle: {
    color: "#173D2B",
    fontSize: 14,
    fontWeight: "800",
  },
  address: {
    color: "#28352E",
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  shareButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#D7DED4",
    backgroundColor: "#FFFFFF",
  },
  directionsButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: "#B7F437",
  },
  directionsText: {
    color: "#173D2B",
    fontSize: 14,
    fontWeight: "800",
  },
});
