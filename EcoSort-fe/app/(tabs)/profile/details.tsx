import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";

import UserAvatar from "@/components/UserAvatar";
import { useSuccessToast } from "@/components/ui/SuccessToast";
import { useProfileContext } from "@/contexts/profile-context";
import { COLLECTION } from "@/styles/collection.theme";

export default function ProfileDetailsScreen() {
  const router = useRouter();
  const { showSuccessToast } = useSuccessToast();
  const { profile, uploadAvatar } = useProfileContext();
  const [avatarBusy, setAvatarBusy] = useState(false);
  const collectorStatusLabel =
    profile.collectorStatus === "approved"
      ? "Đã được duyệt"
      : profile.collectorStatus === "pending"
        ? "Đang chờ duyệt"
        : profile.collectorStatus === "rejected"
          ? "Đã bị từ chối"
          : "Chưa đăng ký";

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/profile");
  };

  const pickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Quyền truy cập",
          "Vui lòng cho phép truy cập thư viện ảnh.",
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      setAvatarBusy(true);
      await uploadAvatar(result.assets[0].uri);
      showSuccessToast("Đã cập nhật ảnh đại diện.");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Không thể tải ảnh lên";
      Alert.alert("Lỗi", msg);
    } finally {
      setAvatarBusy(false);
    }
  };

  const avatarUri = profile.avatarUrl?.trim() || "";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color={COLLECTION.greenDark} />
        </Pressable>
        <Text style={styles.title}>Hồ sơ</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
      <View style={styles.card}>
        <Pressable
          onPress={pickAvatar}
          disabled={avatarBusy}
          style={styles.avatarWrap}
        >
          <View style={styles.avatarFrame}>
            <UserAvatar
              uri={avatarUri}
              fallbackName={profile.fullName}
              size={88}
              borderWidth={2}
              borderColor="#E5E7EB"
            />
            {avatarBusy ? (
              <View style={styles.avatarLoading}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : (
              <View style={styles.avatarBadge}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            )}
          </View>
        </Pressable>
        <Text style={styles.avatarHint}>Chạm để đổi ảnh đại diện</Text>
        <Text style={styles.name}>{profile.fullName}</Text>
        <Text style={styles.email}>{profile.email}</Text>

        <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

        <View style={styles.infoItem}>
          <View style={styles.infoIcon}>
            <Ionicons name="call-outline" size={17} color="#6B7280" />
          </View>
          <View>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <Text style={styles.infoValue}>{profile.phone || "—"}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View style={styles.infoIcon}>
            <Ionicons name="calendar-outline" size={17} color="#6B7280" />
          </View>
          <View>
            <Text style={styles.infoLabel}>Ngày sinh</Text>
            <Text style={styles.infoValue}>{profile.dateOfBirth || "—"}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View style={styles.infoIcon}>
            <Ionicons name="map-outline" size={17} color="#6B7280" />
          </View>
          <View style={styles.addressWrap}>
            <Text style={styles.infoLabel}>Quận/Huyện - Phường/Xã</Text>
            <Text style={styles.infoValue}>{profile.district || "—"}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View style={styles.infoIcon}>
            <Ionicons name="location-outline" size={17} color="#6B7280" />
          </View>
          <View style={styles.addressWrap}>
            <Text style={styles.infoLabel}>Địa chỉ</Text>
            <Text style={styles.infoValue}>{profile.address || "—"}</Text>
          </View>
        </View>

        <View style={styles.statusBlock}>
          <Text style={styles.statusTitle}>Trạng thái tài khoản thu gom</Text>
          <View style={styles.statusChip}>
            <Ionicons name="time-outline" size={14} color="#B45309" />
            <Text style={styles.statusText}>{collectorStatusLabel}</Text>
          </View>
        </View>

        <Pressable
          style={styles.editButton}
          onPress={() => router.push("/(tabs)/profile/edit")}
        >
          <Ionicons name="settings-outline" size={17} color="#fff" />
          <Text style={styles.editButtonText}>Chỉnh sửa hồ sơ</Text>
        </Pressable>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLLECTION.bg,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
    marginBottom: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
  },
  placeholder: {
    width: 36,
    height: 36,
  },
  card: {
    borderWidth: 1,
    borderColor: COLLECTION.border,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    marginTop: 36,
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 40,
    ...COLLECTION.shadow,
  },
  avatarWrap: {
    alignSelf: "center",
    marginTop: -56,
    marginBottom: 4,
  },
  avatarFrame: {
    width: 88,
    height: 88,
    position: "relative",
  },
  avatarLoading: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.35)",
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  avatarHint: {
    textAlign: "center",
    fontSize: 11,
    color: "#94A3B8",
    marginBottom: 8,
  },
  name: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  email: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 14,
    marginTop: 4,
    marginBottom: 6,
  },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 8,
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    backgroundColor: "#F8FAFC",
  },
  infoLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },
  infoValue: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
  },
  addressWrap: {
    flex: 1,
    paddingRight: 8,
  },
  statusBlock: {
    marginTop: 4,
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  statusChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
    backgroundColor: "#FEF3C7",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    color: "#92400E",
    fontSize: 12,
    fontWeight: "600",
  },
  editButton: {
    marginTop: 4,
    height: 46,
    borderRadius: 999,
    backgroundColor: COLLECTION.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    columnGap: 8,
  },
  editButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
