import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

interface ScannerFrameProps {
  isDetecting?: boolean;
  detectedItem?: any;
  categories?: any[]; 
}

const ScannerFrame = ({
  isDetecting = false,
  detectedItem = null,
  categories = [], 
}: ScannerFrameProps) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isDetecting) {
      rotation.value = withRepeat(
        withTiming(360, {
          duration: 2000,
          easing: Easing.linear,
        }),
        -1,
        false,
      );
    } else {
      rotation.value = 0;
    }
  }, [isDetecting]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const getIcon = (name: string) => {
    if (name?.includes("Nhựa")) return "🧴";
    if (name?.includes("Giấy")) return "📄";
    if (name?.includes("Kim loại")) return "🥫";
    if (name?.includes("Thủy tinh")) return "🍶";
    return "♻️";
  };

  return (
    <View style={styles.scannerFrameContainer}>
      <View style={styles.scannerFrame}>
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />

        {isDetecting && (
          <Animated.View style={[styles.loadingIndicator, animatedStyle]}>
            <View style={styles.loadingCircle} />
          </Animated.View>
        )}
      </View>

      {isDetecting && (
        <View style={styles.detectingText}>
          <Text style={styles.detectingLabel}>Đang nhận diện vật thể...</Text>
        </View>
      )}

      {!isDetecting && (
        <View style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <View style={styles.itemIcon}>
              <Text style={styles.iconText}>📍</Text>
            </View>
            <View style={styles.itemInfo}>
             
              <Text style={styles.itemDescription}>
                Giữ máy song song và đặt vật thể vào giữa khung hình để nhận diện chính xác nhất.
              </Text>
            </View>
          </View>
      
          {categories.length > 0 && (
            <View style={styles.categoryList}>
              {categories.map((cat) => (
                <View key={cat.id} style={styles.categoryItem}>
                  <Text style={styles.categoryIcon}>{getIcon(cat.name)}</Text>
                  <Text style={styles.categoryText}>{cat.name}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  scannerFrameContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  scannerFrame: {
    width: 280,
    height: 280,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 48,
    height: 48,
    borderColor: "#66DF98",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 18,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 18,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 18,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 18,
  },
  loadingIndicator: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    top: "50%",
    left: "50%",
    marginTop: -60,
    marginLeft: -60,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "rgba(102, 223, 152, 0.3)",
    borderTopColor: "#66DF98",
  },
  detectingText: {
    marginTop: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 20,
  },
  detectingLabel: {
    color: "#E6F8E8",
    fontSize: 13,
  },
  itemCard: {
    marginTop: 20,
    backgroundColor: "rgba(20, 30, 48, 0.85)",
    borderRadius: 16,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#66DF98",
    width: "85%",
  },
  itemHeader: {
    flexDirection: "row",
    marginBottom: 12,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "rgba(102, 223, 152, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  itemDescription: {
    color: "#A8D5BA",
    fontSize: 12,
  },
  itemActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "rgba(102, 223, 152, 0.2)",
    paddingTop: 10,
  },
  actionButton: {
    paddingVertical: 6,
  },
  actionLabel: {
    color: "#66DF98",
    fontSize: 12,
  },
  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 10,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(102, 223, 152, 0.15)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    margin: 4,
  },
  categoryIcon: {
    marginRight: 4,
    fontSize: 12,
  },
  categoryText: {
    color: "#66DF98",
    fontSize: 11,
  },
});

export default ScannerFrame;
