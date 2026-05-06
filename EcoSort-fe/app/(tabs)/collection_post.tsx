import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import api from '@/constants/api';
import { ThemedText } from '@/components/themed-text';

type WasteItem = {
  id: number;
  name: string;
  recyclable: boolean;
  note: string | null;
};

type WasteCategory = {
  id: number;
  name: string;
  description: string | null;
  recyclable: boolean;
  items: WasteItem[];
};

export default function ExploreScreen() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchWaste = async () => {
      try {
        const response = await api.get('/waste/recyclable');
        setCategories(response.data.data || []);
      } catch (err) {
        console.error(err);
        setError('Không thể tải dữ liệu rác tái chế. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    fetchWaste();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Quản lý rác tái chế
      </ThemedText>
      <ThemedText type="default" style={styles.subtitle}>
        Danh sách nhóm và mục rác có thể tái chế từ cơ sở dữ liệu.
      </ThemedText>

      {loading ? (
        <ActivityIndicator size="large" color="#0A704F" style={styles.spinner} />
      ) : error ? (
        <ThemedText type="default" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : (
        categories.map((category) => (
          <View key={category.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <ThemedText type="titleMedium" style={styles.cardTitle}>
                {category.name}
              </ThemedText>
              <ThemedText type="caption" style={styles.badge}>
                TÁI CHẾ
              </ThemedText>
            </View>
            <ThemedText type="default" style={styles.categoryDescription}>
              {category.description || 'Không có mô tả'}
            </ThemedText>
            {category.items.length ? (
              category.items.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                  <ThemedText style={styles.itemNote}>{item.note || 'Không có ghi chú'}</ThemedText>
                </View>
              ))
            ) : (
              <ThemedText type="default">Không có mục rác cho nhóm này.</ThemedText>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    marginBottom: 20,
    color: '#4A4A4A',
  },
  spinner: {
    marginTop: 40,
  },
  errorText: {
    marginTop: 20,
    color: '#D32F2F',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  badge: {
    fontSize: 12,
    color: '#0A704F',
    fontWeight: '700',
  },
  categoryDescription: {
    marginBottom: 12,
    color: '#6B7280',
  },
  itemRow: {
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#F3FDF7',
    borderRadius: 14,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemNote: {
    marginTop: 4,
    fontSize: 13,
    color: '#4B5563',
  },
});
