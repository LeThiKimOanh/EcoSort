import { SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function ScanResultHistoryScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title}>Lịch sử quét</Text>
        <Text style={styles.subtitle}>Tính năng đang được hoàn thiện.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  title: { fontSize: 20, fontWeight: "700", color: "#111827", marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#64748B", textAlign: "center" },
});
