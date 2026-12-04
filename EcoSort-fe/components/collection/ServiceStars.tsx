import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function starName(score: number, index: number): "star" | "star-half" | "star-outline" {
  const fill = score - index;
  if (fill >= 1) return "star";
  if (fill >= 0.5) return "star-half";
  return "star-outline";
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
  const caption = total
    ? score.toFixed(1).replace(".", ",")
    : "Chưa có đánh giá";

  return (
    <View style={[styles.wrap, align === "end" && styles.end]}>
      <View style={styles.stars}>
        {[0, 1, 2, 3, 4].map((index) => (
          <Ionicons
            key={index}
            name={total ? starName(score, index) : "star-outline"}
            size={size}
            color={total ? "#F59E0B" : "#CBD5E1"}
          />
        ))}
      </View>
      <Text style={[styles.caption, align === "end" && styles.captionEnd]} numberOfLines={1}>
        {caption}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  end: { alignItems: "flex-end", flex: 1 },
  stars: { flexDirection: "row", gap: 2 },
  caption: { color: "#64748B", fontSize: 12, fontWeight: "600" },
  captionEnd: { textAlign: "right" },
});
