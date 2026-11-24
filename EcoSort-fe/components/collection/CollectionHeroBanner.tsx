import { Image, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

/**
 * Poster truyền thông thu gom — cùng bố cục banner tab Quét rác:
 * ảnh nền + gradient + chữ truyền thông + dòng gợi ý bên dưới.
 */
export default function CollectionHeroBanner() {
  return (
    <View style={styles.wrapper}>
      <View style={styles.bannerContainer}>
        <Image
          source={require("@/assets/images/phongcanh.jpg")}
          style={styles.bannerImage}
        />
        <LinearGradient
          colors={["rgba(13,57,39,0.05)", "rgba(13,57,39,0.86)"]}
          style={styles.bannerOverlay}
        >
          <Text style={styles.eyebrow}>ECOSORT · THU GOM XANH</Text>
          <Text style={styles.bannerTitle}>
            Đăng bài hôm nay.{"\n"}Phế liệu được thu đúng cách.
          </Text>
          <Text style={styles.bannerDescription}>
            Kết nối người bán và người thu gom gần bạn — theo dõi trạng thái,
            nhận đề nghị và hoàn tất giao dịch ngay trên app.
          </Text>
        </LinearGradient>
      </View>

      <View style={styles.helperRow}>
        <Ionicons name="leaf-outline" size={17} color="#58806A" />
        <Text style={styles.helperText}>
          Mẹo: ghi rõ loại phế liệu, khối lượng và địa chỉ để người thu gom nhận
          đơn nhanh hơn.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 22,
  },
  bannerContainer: {
    height: 215,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#DCEBDD",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  bannerOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "flex-end",
    padding: 18,
  },
  eyebrow: {
    color: "#E4F5E9",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 48,
  },
  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
    maxWidth: "96%",
  },
  bannerDescription: {
    color: "#F0F7F1",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    maxWidth: "96%",
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    marginTop: 11,
    paddingHorizontal: 3,
  },
  helperText: {
    flex: 1,
    color: "#5D7568",
    fontSize: 12,
    lineHeight: 17,
  },
});
