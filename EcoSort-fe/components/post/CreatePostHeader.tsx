import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const GREEN = "#078653";
export default function CreatePostHeader() {
  const steps = [
    { icon: "camera-outline" as const, label: "1. Quét rác", done: true },
    {
      icon: "text-box-search-outline" as const,
      label: "2. Kết quả nhận diện",
      done: true,
    },
    {
      icon: "pencil-outline" as const,
      label: "3. Chi tiết thu gom",
      done: false,
    },
  ];
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>Bước 3/3</Text>
        <Text style={styles.title}>Chi tiết thu gom</Text>
        <Text style={styles.subtitle}>
          Hoàn tất thông tin để người thu gom có thể liên hệ với bạn
        </Text>
      </View>
      <View style={styles.progress}>
        {steps.map((step, i) => (
          <React.Fragment key={step.label}>
            <View style={styles.step}>
              <View style={[styles.circle, i === 2 && styles.current]}>
                <MaterialCommunityIcons
                  name={step.icon}
                  size={19}
                  color={i === 2 ? "#FFF" : GREEN}
                />
              </View>
              <Text style={[styles.stepLabel, i === 2 && styles.currentLabel]}>
                {step.label}
              </Text>
              {step.done ? (
                <MaterialCommunityIcons
                  name="check-circle"
                  size={17}
                  color="#15803D"
                />
              ) : null}
            </View>
            {i < 2 ? <View style={styles.line} /> : null}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { marginBottom: 2 },
  heading: { marginBottom: 18 },
  eyebrow: { color: GREEN, fontWeight: "800", fontSize: 14, marginBottom: 5 },
  title: { fontSize: 28, fontWeight: "900", color: "#12332B", marginBottom: 7 },
  subtitle: { fontSize: 14, lineHeight: 21, color: "#71817C" },
  progress: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  step: { alignItems: "center", gap: 6, flex: 1 },
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#E1F5EB",
    alignItems: "center",
    justifyContent: "center",
  },
  current: { backgroundColor: GREEN },
  stepLabel: {
    fontSize: 10,
    color: "#49645A",
    textAlign: "center",
    fontWeight: "600",
  },
  currentLabel: { color: GREEN, fontWeight: "800" },
  line: {
    height: 2,
    backgroundColor: "#91D6B5",
    flex: 0.5,
    marginTop: 18,
    marginHorizontal: 2,
  },
});
