import React from "react";
import { ScrollView, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

type Tip = {
  id?: string | number;
  title?: string;
  description?: string;
  desc?: string;
};
type Props = { tips?: Tip[] };
const tipIcon = (index: number) =>
  index % 3 === 0
    ? "bottle-soda-outline"
    : index % 3 === 1
      ? "sprout-outline"
      : "earth";

export default function EcoTips({ tips = [] }: Props) {
  if (!tips.length) return null;
  return (
    <View style={styles.tipsSection}>
      <View style={[styles.sectionHeadingRow, styles.tipsHeading]}>
        <Text style={styles.sectionTitle}>Mẹo sống xanh</Text>
        <View style={styles.tipsSeeAll}>
          <Text style={styles.textLinkLabel}>Xem tất cả</Text>
          <Ionicons name="arrow-forward" size={14} color="#28583D" />
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tipsScrollContent}
      >
        {tips.map((tip, index) => (
          <View
            key={String(tip.id ?? `${tip.title}-${index}`)}
            style={[
              styles.tipCard,
              index % 2 ? styles.tipCardCream : styles.tipCardGreen,
            ]}
          >
            <View style={styles.tipIllustration}>
              <MaterialCommunityIcons
                name={
                  tipIcon(index) as keyof typeof MaterialCommunityIcons.glyphMap
                }
                size={39}
                color="#1d9c43"
              />
            </View>
            <Text style={styles.tipTitle} numberOfLines={2}>
              {tip.title}
            </Text>
            {tip.description || tip.desc ? (
              <Text style={styles.tipDescription} numberOfLines={3}>
                {tip.description || tip.desc}
              </Text>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
