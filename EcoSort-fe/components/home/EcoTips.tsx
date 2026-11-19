import React from "react";
import { Image, Text, View, ScrollView } from "react-native";

import homeStyles from "@/styles/home.styles";
import styles from "@/styles/eco-tips.styles";

type Tip = {
  id?: string | number;
  title?: string;
  description?: string;
  desc?: string;
  image_url?: string | null;
  imageUrl?: string | null;
};

type Props = {
  tips?: Tip[];
};

const tipImages = [
  "https://i.pinimg.com/736x/8a/a0/35/8aa03544eb18366ed63d95f283e65f59.jpg",
  "https://i.pinimg.com/736x/b8/32/52/b83252afd77afc0a2450fdad3b297364.jpg",
  "https://i.pinimg.com/736x/8b/0b/1f/8b0b1f39b6ac2c17a5ac20610ed9de28.jpg",
  "https://i.pinimg.com/1200x/e1/e5/e0/e1e5e0854a22517aa4fcba4685fba683.jpg",
];

export default function EcoTips({ tips = [] }: Props) {
  if (!tips.length) return null;

  return (
    <View style={styles.section}>
      {/* SECTION HEADER */}
      <View style={[homeStyles.sectionHeadingRow, styles.heading]}>
        <View>
          <Text style={homeStyles.sectionTitle}>Cùng sống xanh</Text>
          <Text style={styles.subtitle}>Những hành động nhỏ, thay đổi lớn</Text>
        </View>
      </View>

      {/* TIP CARDS */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {tips.map((tip, index) => {
          const image =
            tip.image_url ||
            tip.imageUrl ||
            tipImages[index % tipImages.length];

          return (
            <View
              key={String(tip.id ?? `${tip.title}-${index}`)}
              style={styles.card}
            >
              <Image
                source={{ uri: image }}
                style={styles.image}
                resizeMode="cover"
              />

              <View style={styles.content}>
                <Text style={styles.title}>
                  {tip.title || "Cùng sống xanh"}
                </Text>

                {tip.description || tip.desc ? (
                  <Text style={styles.description}>
                    {tip.description || tip.desc}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
