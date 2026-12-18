import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { showAppDialog } from "@/components/ui/AppDialog";
import { submitCollectionRating } from "@/services/collection_post.service";
import { COLLECTION } from "@/styles/collection.theme";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

const STAR_LABELS = ["", "Chưa tốt", "Tạm được", "Hài lòng", "Rất tốt", "Tuyệt vời"];
const PRAISE = ["Thân thiện", "Cẩn thận", "Đúng giờ", "Thái độ tốt", "Nhanh gọn", "Sạch sẽ"];

const CONFETTI = [
  { color: "#16A34A", left: 6, width: 12, height: 62, drift: -24, spin: -18, delay: 0, duration: 1700 },
  { color: "#F5B400", left: 14, width: 9, height: 46, drift: 16, spin: 14, delay: 180, duration: 1900 },
  { color: "#FB7185", left: 24, width: 14, height: 14, drift: -10, spin: 28, delay: 80, duration: 1600 },
  { color: "#38BDF8", left: 33, width: 8, height: 50, drift: 20, spin: -12, delay: 260, duration: 2000 },
  { color: "#FDE68A", left: 44, width: 11, height: 11, drift: -6, spin: 40, delay: 40, duration: 1500 },
  { color: "#A3E635", left: 54, width: 10, height: 54, drift: 12, spin: 16, delay: 320, duration: 1850 },
  { color: "#F97316", left: 64, width: 8, height: 40, drift: -18, spin: -22, delay: 140, duration: 1750 },
  { color: "#FFFFFF", left: 73, width: 12, height: 12, drift: 8, spin: 32, delay: 220, duration: 1550 },
  { color: "#4ADE80", left: 82, width: 11, height: 58, drift: 22, spin: -14, delay: 60, duration: 1950 },
  { color: "#F5B400", left: 91, width: 9, height: 44, drift: -14, spin: 18, delay: 300, duration: 1800 },
];

const SPARKLES = [
  { x: -128, y: -108, size: 18, delay: 0 },
  { x: 118, y: -86, size: 14, delay: 180 },
  { x: -104, y: 36, size: 12, delay: 320 },
  { x: 112, y: 58, size: 16, delay: 90 },
  { x: 4, y: -138, size: 20, delay: 240 },
  { x: -36, y: 118, size: 13, delay: 400 },
  { x: 64, y: -28, size: 10, delay: 140 },
  { x: -70, y: -24, size: 11, delay: 280 },
];

function FlyingRibbon({
  color,
  left,
  width,
  height,
  drift,
  spin,
  delay,
  duration,
}: (typeof CONFETTI)[number]) {
  const [progress] = useState(() => new Animated.Value(0));
  const { height: screenHeight } = useWindowDimensions();

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, duration, progress]);

  const travel = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [36, -(screenHeight + 80)],
  });
  const sway = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, drift],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${spin}deg`, `${-spin}deg`],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.08, 0.72, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ribbon,
        {
          left: `${left}%`,
          width,
          height,
          backgroundColor: color,
          borderRadius: width === height ? 3 : 4,
          opacity,
          transform: [{ translateY: travel }, { translateX: sway }, { rotate }],
        },
      ]}
    />
  );
}

function Twinkle({ x, y, size, delay }: (typeof SPARKLES)[number]) {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(pulse, { toValue: 1, duration: 460, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 460, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1.3] });
  const opacity = pulse.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0.05, 1, 0.2] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.sparkle, { marginLeft: x, marginTop: y, opacity, transform: [{ scale }] }]}
    >
      <Ionicons name="sparkles" size={size} color="#F5B400" />
    </Animated.View>
  );
}

function CelebrationOverlay({ onClose }: { onClose: () => void }) {
  const [cardScale] = useState(() => new Animated.Value(0.68));
  const [cardOpacity] = useState(() => new Animated.Value(0));
  const [cardRise] = useState(() => new Animated.Value(84));
  const [ring] = useState(() => new Animated.Value(0.7));

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(cardOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(cardScale, { toValue: 1, friction: 6, tension: 78, useNativeDriver: true }),
      Animated.spring(cardRise, { toValue: 0, friction: 7, tension: 58, useNativeDriver: true }),
    ]);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1.45, duration: 880, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 0.82, duration: 880, useNativeDriver: true }),
      ]),
    );
    entrance.start();
    pulse.start();
    return () => pulse.stop();
  }, [cardOpacity, cardRise, cardScale, ring]);

  return (
    <Modal visible transparent statusBarTranslucent animationType="none" onRequestClose={() => {}}>
      <View style={styles.thanksBackdrop}>
        {CONFETTI.map((item) => (
          <FlyingRibbon key={`${item.left}-${item.delay}`} {...item} />
        ))}
        {SPARKLES.map((item) => (
          <Twinkle key={`${item.x}-${item.y}`} {...item} />
        ))}
        <Animated.View
          pointerEvents="none"
          style={[styles.thanksRing, { opacity: cardOpacity, transform: [{ scale: ring }] }]}
        />
        <Animated.View
          style={[
            styles.thanksCard,
            { opacity: cardOpacity, transform: [{ translateY: cardRise }, { scale: cardScale }] },
          ]}
        >
          <View style={styles.bannerWrap}>
            <View style={styles.bannerNotch} />
            <View style={styles.banner}>
              <Ionicons name="sparkles" size={15} color="#FFF7D6" />
              <Text style={styles.bannerText}>Chúc mừng</Text>
              <Ionicons name="sparkles" size={15} color="#FFF7D6" />
            </View>
            <View style={[styles.bannerNotch, styles.bannerNotchRight]} />
          </View>
          <View style={styles.thanksIcon}>
            <Ionicons name="checkmark" size={36} color="#fff" />
          </View>
          <Text style={styles.thanksTitle}>Đã gửi</Text>
          <Text style={styles.thanksBody}>Cảm ơn bạn đã phản hồi.</Text>
          <Pressable style={styles.okBtn} onPress={onClose}>
            <Text style={styles.okText}>OK</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function CollectionRateScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    postId?: string | string[];
    collectorName?: string | string[];
    collectorAvatar?: string | string[];
  }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId;
  const collectorName =
    (Array.isArray(params.collectorName) ? params.collectorName[0] : params.collectorName) ||
    "Người thu gom";
  const rawAvatar = Array.isArray(params.collectorAvatar)
    ? params.collectorAvatar[0]
    : params.collectorAvatar;
  const avatarUrl = rawAvatar ? resolveAvatarDisplayUrl(rawAvatar) : "";

  const [stars, setStars] = useState(0);
  const [praises, setPraises] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [thanks, setThanks] = useState(false);
  const leaving = useRef(false);

  const togglePraise = (label: string) => {
    setPraises((current) =>
      current.includes(label) ? current.filter((item) => item !== label) : [...current, label],
    );
  };

  const closeAfterThanks = () => {
    if (leaving.current) return;
    leaving.current = true;
    router.back();
  };

  const showThanks = () => {
    setThanks(true);
  };

  const send = async () => {
    if (!postId || !stars || sending) return;
    const note = [praises.join(" · "), comment.trim()].filter(Boolean).join("\n").slice(0, 300);
    try {
      setSending(true);
      await submitCollectionRating(postId, { stars, comment: note });
      showThanks();
    } catch (err: any) {
      showAppDialog("Không gửi được", err?.response?.data?.message || "Hãy thử lại.");
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="close" size={26} color="#E11D48" />
        </Pressable>
        <Text style={styles.headerTitle}>Đánh giá dịch vụ</Text>
        <View style={styles.closeBtn} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            {avatarUrl && !avatarFailed ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatar}
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarLetter}>{collectorName[0] || "C"}</Text>
              </View>
            )}
            <Text style={styles.name}>{collectorName}</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable key={value} onPress={() => setStars(value)} hitSlop={6}>
                  <Ionicons
                    name={value <= stars ? "star" : "star-outline"}
                    size={40}
                    color="#F5B400"
                  />
                </Pressable>
              ))}
            </View>
            <Text style={styles.starLabel}>
              {stars ? STAR_LABELS[stars] : "Chạm vào sao để đánh giá"}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Người thu gom thế nào?</Text>
          <View style={styles.chips}>
            {PRAISE.map((label) => {
              const selected = praises.includes(label);
              return (
                <Pressable
                  key={label}
                  style={[styles.chip, selected && styles.chipOn]}
                  onPress={() => togglePraise(label)}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Gửi lời khen của bạn</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Viết vài lời cho người thu gom"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            multiline
            maxLength={300}
          />
          <Text style={styles.note}>
            Đánh giá giúp người thu gom phục vụ tốt hơn. Bạn chỉ gửi được một lần cho đơn này.
          </Text>
        </ScrollView>

        <Pressable
          style={[styles.sendBtn, (!stars || sending) && styles.sendBtnOff]}
          onPress={() => void send()}
          disabled={!stars || sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.sendText}>Gửi đi</Text>
          )}
        </Pressable>
      </KeyboardAvoidingView>

      {thanks ? <CelebrationOverlay onClose={closeAfterThanks} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingBottom: 6,
  },
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  hero: { alignItems: "center", paddingTop: 8, paddingBottom: 18 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: "#F5B400",
    backgroundColor: "#F8FAFC",
  },
  avatarFallback: { alignItems: "center", justifyContent: "center", backgroundColor: "#E7F6EF" },
  avatarLetter: { fontSize: 34, fontWeight: "800", color: COLLECTION.greenDark },
  name: { marginTop: 12, fontSize: 18, fontWeight: "700", color: "#64748B" },
  stars: { flexDirection: "row", gap: 8, marginTop: 16 },
  starLabel: { marginTop: 10, fontSize: 16, color: "#64748B", fontWeight: "600" },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 12,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
  },
  chipOn: { backgroundColor: "#E7F6EF" },
  chipText: { color: "#334155", fontWeight: "700", fontSize: 14 },
  chipTextOn: { color: COLLECTION.greenDark },
  input: {
    minHeight: 88,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: "top",
    color: "#0F172A",
    fontSize: 15,
  },
  note: {
    marginTop: 14,
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  sendBtn: {
    marginHorizontal: 16,
    marginBottom: 8,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnOff: { opacity: 0.45 },
  sendText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  thanksBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  ribbon: {
    position: "absolute",
    bottom: 0,
  },
  sparkle: {
    position: "absolute",
    left: "50%",
    top: "46%",
  },
  thanksRing: {
    position: "absolute",
    width: 230,
    height: 230,
    left: "50%",
    top: "50%",
    marginLeft: -115,
    marginTop: -115,
    borderRadius: 115,
    borderWidth: 2,
    borderColor: "rgba(245, 180, 0, 0.55)",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  thanksCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#fff",
    borderRadius: 24,
    alignItems: "center",
    paddingTop: 22,
    paddingBottom: 28,
    paddingHorizontal: 20,
    shadowColor: "#0F172A",
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },
  bannerWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F5B400",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bannerText: {
    color: "#7A4B00",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  bannerNotch: {
    width: 0,
    height: 0,
    borderTopWidth: 16,
    borderBottomWidth: 16,
    borderRightWidth: 12,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: "#D97706",
  },
  bannerNotchRight: {
    borderRightWidth: 0,
    borderLeftWidth: 12,
    borderLeftColor: "#D97706",
  },
  thanksIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  thanksTitle: { marginTop: 16, fontSize: 24, fontWeight: "800", color: "#0F172A" },
  thanksBody: { marginTop: 6, fontSize: 16, color: "#64748B", textAlign: "center" },
  okBtn: {
    marginTop: 18,
    minWidth: 148,
    minHeight: 46,
    paddingHorizontal: 28,
    borderRadius: 12,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
  },
  okText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
