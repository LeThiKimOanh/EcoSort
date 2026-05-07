import { Image } from "expo-image";
import { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

function initialsFromName(name: string | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    const w = parts[0];
    return w.length <= 2 ? w.toUpperCase() : w.slice(0, 2).toUpperCase();
  }
  const a = parts[0][0] ?? "";
  const b = parts[parts.length - 1][0] ?? "";
  return `${a}${b}`.toUpperCase();
}

type Props = {
  uri?: string | null;
  fallbackName?: string;
  size: number;
  style?: StyleProp<ViewStyle>;
  borderWidth?: number;
  borderColor?: string;
};

export default function UserAvatar({
  uri,
  fallbackName,
  size,
  style,
  borderWidth = 0,
  borderColor = "#E5E7EB",
}: Props) {
  const trimmed = (uri ?? "").trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  const label = useMemo(() => initialsFromName(fallbackName), [fallbackName]);
  const showPhoto = trimmed.length > 0 && !failed;

  const frame: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    overflow: "hidden",
    borderWidth,
    borderColor,
    backgroundColor: "#E8EDF3",
    alignItems: "center",
    justifyContent: "center",
  };

  if (!showPhoto) {
    return (
      <View style={[frame, style]}>
        <Text style={[styles.initials, { fontSize: Math.max(12, size * 0.34) }]}>
          {label}
        </Text>
      </View>
    );
  }

  return (
    <View style={[frame, style]}>
      <Image
        source={{ uri: trimmed }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={120}
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
        recyclingKey={trimmed}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  initials: {
    fontWeight: "700",
    color: "#0A704F",
  },
});
