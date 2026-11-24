import { ReactNode, useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { COLLECTION } from "@/styles/collection.theme";

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onBack?: () => void;
  right?: ReactNode;
  style?: ViewStyle;
};

/** Compact header inspired by Quét rác tab — clean, light, eco-green. */
export default function CollectionHeader({
  title,
  subtitle,
  eyebrow = "EcoSort",
  onBack,
  right,
  style,
}: Props) {
  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/collection_hub");
  };

  return (
    <Animated.View style={[styles.wrap, style, { opacity: fade }]}>
      <Pressable
        onPress={handleBack}
        style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
      >
        <Ionicons name="chevron-back" size={18} color={COLLECTION.greenDark} />
      </Pressable>

      <View style={styles.brandMark}>
        <Ionicons name="bicycle" size={18} color="#FFFFFF" />
      </View>

      <View style={styles.titleWrap}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: COLLECTION.bg,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLLECTION.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLLECTION.border,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  titleWrap: { flex: 1, minWidth: 0 },
  eyebrow: {
    color: COLLECTION.greenMid,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: COLLECTION.greenDark,
  },
  subtitle: {
    marginTop: 1,
    fontSize: 11,
    color: COLLECTION.muted,
  },
  right: {
    minWidth: 36,
    alignItems: "flex-end",
    justifyContent: "center",
  },
});
