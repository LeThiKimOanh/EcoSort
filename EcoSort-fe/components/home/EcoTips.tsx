import React from "react";

import { View, Text, ScrollView } from "react-native";

import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import styles from "@/styles/home.styles";

interface Props {
  tips?: any[];
}

const mockTips = [
  {
    id: 1,

    title: "Tái chế chai nhựa",

    description: "Rửa sạch và ép dẹp chai trước khi bỏ vào thùng tái chế.",
  },

  {
    id: 2,

    title: "Mang túi vải",

    description: "Giảm sử dụng túi nilon khi đi siêu thị hoặc mua sắm.",
  },

  {
    id: 3,

    title: "Phân loại rác",

    description: "Tách riêng rác hữu cơ và rác tái chế để dễ xử lý hơn.",
  },
];

export default function EcoTips({ tips = mockTips }: Props) {
  const tipData = tips.length > 0 ? tips : mockTips;

  return (
    <View style={styles.tipsSection}>
      <Text
        style={[
          styles.sectionTitleDark,
          {
            paddingHorizontal: 20,
          },
        ]}
      >
        Mẹo nhỏ sống xanh
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tipsScrollContent}
      >
        {tipData.map((item, index) => (
          <View
            key={index}
            style={[
              styles.tipCard,
              {
                backgroundColor: "#E4F5ED",
              },
            ]}
          >
            <View style={styles.tipIconBg}>
              {index % 2 === 0 ? (
                <MaterialCommunityIcons
                  name="recycle"
                  size={20}
                  color="#0A704F"
                />
              ) : (
                <Feather name="shopping-bag" size={18} color="#0A704F" />
              )}
            </View>

            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>{item.title}</Text>

              <Text style={styles.tipDesc}>
                {item.desc || item.description}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
