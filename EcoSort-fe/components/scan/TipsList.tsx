import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TipsList = () => (
  <View style={styles.sectionContainer}>
    <Text style={[styles.sectionTitle, { marginBottom: 16 }]}>Mẹo nhỏ</Text>

    <View style={styles.tipCard}>
      <Ionicons name="water-outline" size={26} color="#0A704F" style={styles.tipIcon} />
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>Rửa sạch & Làm khô</Text>
        <Text style={styles.tipDesc}>
          Rửa sạch rác trước khi quét giúp hệ thống nhận diện chính xác hơn và bảo vệ môi trường.
        </Text>
      </View>
    </View>

    <View style={styles.tipCard}>
      <Ionicons name="sunny-outline" size={26} color="#0A704F" style={styles.tipIcon} />
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>Ánh sáng tự nhiên</Text>
        <Text style={styles.tipDesc}>
          Nên quét rác ở nơi có đủ ánh sáng để camera bắt được chi tiết vật liệu.
        </Text>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#F0F7F4', 
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  tipIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  tipDesc: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
});

export default TipsList;