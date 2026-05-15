import React from "react";

import { View, Text, ScrollView } from "react-native";

import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";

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

  const renderIcon = (index: number) => {
    switch (index % 3) {
      case 0:
        return (
          <MaterialCommunityIcons name="recycle" size={22} color="#16A34A" />
        );

      case 1:
        return <Feather name="shopping-bag" size={20} color="#2563EB" />;

      default:
        return <Ionicons name="leaf-outline" size={22} color="#D97706" />;
    }
  };

  return (
    <View style={styles.tipsSection}>
      <View style={styles.tipsHeader}>
        <View>
          <Text style={styles.sectionTitleDark}>Mẹo sống xanh</Text>

          <Text style={styles.sectionSubTitle}>
            Những hành động nhỏ giúp bảo vệ môi trường
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tipsScrollContent}
      >
        {tipData.map((item, index) => (
          <View key={item.id} style={styles.modernTipCard}>
            <View style={styles.tipTopRow}>
              <View
                style={[
                  styles.modernTipIcon,
                  index % 3 === 0 && {
                    backgroundColor: "#DCFCE7",
                  },
                  index % 3 === 1 && {
                    backgroundColor: "#DBEAFE",
                  },
                  index % 3 === 2 && {
                    backgroundColor: "#FEF3C7",
                  },
                ]}
              >
                {renderIcon(index)}
              </View>

              <View style={styles.tipBadge}>
                <Text style={styles.tipBadgeText}>ECO</Text>
              </View>
            </View>

            <Text style={styles.modernTipTitle}>{item.title}</Text>

            <Text style={styles.modernTipDesc}>
              {item.desc || item.description}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
