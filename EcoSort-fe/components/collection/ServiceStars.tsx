import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function starName(score: number, index: number): "star" | "star-half" | "star-outline" {
  const fill = score - index;
  if (fill >= 1) return "star";
  if (fill >= 0.5) return "star-half";
  return "star-outline";
}

export function ScoreStars({
  average,
  count,
  size = 14,
}: {
  average?: number | null;
  count?: number | null;
  size?: number;
}) {
  const total = Number(count || 0);
  const raw = Number(average);
  const score = total && Number.isFinite(raw) ? Math.max(0, Math.min(5, raw)) : 0;

  return (
    <View style={styles.stars}>
      {[0, 1, 2, 3, 4].map((index) => (
        <Ionicons
          key={index}
          name={total ? starName(score, index) : "star-outline"}
          size={size}
          color={total ? "#F5B400" : "#D1D5DB"}
        />
      ))}
    </View>
  );
}

export function ServiceStars({
  average,
  count,
  size = 16,
  align = "start",
}: {
  average?: number | null;
  count?: number | null;
  size?: number;
  align?: "start" | "end";
}) {
  const total = Number(count || 0);
  const raw = Number(average);
  const score = total && Number.isFinite(raw) ? Math.max(0, Math.min(5, raw)) : 0;
  const caption = total ? score.toFixed(1).replace(".", ",") : "Chưa có đánh giá";

  return (
    <View style={[styles.wrap, align === "end" && styles.end]}>
      {total ? (
        <Text style={[styles.caption, align === "end" && styles.captionEnd]} numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
      <ScoreStars average={average} count={count} size={size} />
      {total ? null : (
        <Text style={[styles.empty, align === "end" && styles.captionEnd]} numberOfLines={1}>
          {caption}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  end: { flex: 1, justifyContent: "flex-end" },
  stars: { flexDirection: "row", gap: 1 },
  caption: { color: "#0A704F", fontSize: 14, fontWeight: "800" },
  captionEnd: { textAlign: "right" },
  empty: { color: "#94A3B8", fontSize: 12, fontWeight: "600", flexShrink: 1 },
});
