import React from "react";
import { View, Text, ScrollView } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import styles from "@/styles/home.styles";

const tipsData = [
  {
    id: "1",
    title: "Tái chế chai nhựa",
    desc: "Rửa sạch và ép dẹp chai nhựa trước khi phân loại.",
    icon: "recycle",
    iconColor: "#0A704F",
    bgColor: "#E4F5ED",
  },
  {
    id: "2",
    title: "Hạn chế túi nilon",
    desc: "Mang theo túi vải khi mua sắm.",
    icon: "shopping-bag",
    iconColor: "#0A704F",
    bgColor: "#E4F5ED",
  },
];

const EcoTips = () => (
  <View style={styles.tipsSection}>
    <Text style={[styles.sectionTitleDark, { paddingHorizontal: 20 }]}>
      Mẹo nhỏ sống xanh
    </Text>

    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tipsScrollContent}
    >
      {tipsData.map((item) => (
        <View
          key={item.id}
          style={[styles.tipCard, { backgroundColor: item.bgColor }]}
        >
          <View style={styles.tipIconBg}>
            {item.icon === "shopping-bag" ? (
              <Feather name="shopping-bag" size={18} color={item.iconColor} />
            ) : (
              <MaterialCommunityIcons
                name={item.icon as any}
                size={20}
                color={item.iconColor}
              />
            )}
          </View>

          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>{item.title}</Text>
            <Text style={styles.tipDesc}>{item.desc}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  </View>
);

export default EcoTips;
