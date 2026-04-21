import axios from "axios";
import { router } from "expo-router";
import { useState } from "react";
import { useProfileContext } from "@/contexts/profile-context";
import { getApiBaseUrl } from "@/constants/api";
import { loginAPI } from "../../services/auth.service";
import { saveToken } from "../../utils/storage";
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: W } = Dimensions.get("window");

const PRIMARY = "#2ED17B";
const SURFACE = "#F6F8FA";
const BORDER = "#E2E8F0";
const TEXT_MAIN = "#1A1D23";
const TEXT_MUTED = "#8A95A3";

function EcoLogo() {
  return (
    <View style={logo.wrap}>
      <View
        style={[logo.wing, { transform: [{ rotate: "45deg" }], left: 2 }]}
      />
      <View
        style={[logo.wing, { transform: [{ rotate: "-45deg" }], right: 2 }]}
      />
    </View>
  );
}

const logo = StyleSheet.create({
  wrap: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  wing: {
    width: 14,
    height: 24,
    backgroundColor: PRIMARY,
    borderRadius: 7,
    position: "absolute",
  },
});

function InputField({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = "default",
  icon,
  rightIcon,
  onRightIconPress,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: any;
  icon: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
}) {
  const borderAnim = useSharedValue(0);
  const borderStyle = useAnimatedStyle(() => ({
    borderColor: borderAnim.value === 1 ? PRIMARY : BORDER,
    borderWidth: borderAnim.value === 1 ? 1.5 : 1,
  }));

  return (
    <View style={field.wrapper}>
      <Text style={field.label}>{label}</Text>
      <Animated.View style={[field.inputRow, borderStyle]}>
        <View style={field.iconLeft}>{icon}</View>
        <TextInput
          style={field.input}
          placeholder={placeholder}
          placeholderTextColor={TEXT_MUTED}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          onFocus={() => {
            borderAnim.value = withSpring(1);
          }}
          onBlur={() => {
            borderAnim.value = withSpring(0);
          }}
        />
        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            style={field.iconRight}
            hitSlop={10}
          >
            {rightIcon}
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

const field = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: "600", color: TEXT_MAIN, marginBottom: 8 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: SURFACE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    height: 52,
  },
  iconLeft: { marginRight: 10 },
  iconRight: { marginLeft: 10 },
  input: { flex: 1, fontSize: 15, color: TEXT_MAIN, height: "100%" },
});

function IconMail() {
  return (
    <View
      style={{
        width: 20,
        height: 14,
        borderWidth: 1.5,
        borderColor: TEXT_MUTED,
        borderRadius: 3,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 8,
          borderRightWidth: 8,
          borderBottomWidth: 7,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: TEXT_MUTED,
          position: "absolute",
          top: 0,
        }}
      />
    </View>
  );
}

function IconLock() {
  return (
    <View
      style={{
        width: 20,
        height: 20,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 12,
          height: 9,
          backgroundColor: TEXT_MUTED,
          borderRadius: 2,
          marginTop: 4,
        }}
      />
      <View
        style={{
          width: 10,
          height: 7,
          borderWidth: 1.5,
          borderColor: TEXT_MUTED,
          borderRadius: 3,
          position: "absolute",
          top: 0,
          borderBottomWidth: 0,
        }}
      />
    </View>
  );
}

function IconEye({ hidden }: { hidden: boolean }) {
  return (
    <View
      style={{
        width: 20,
        height: 20,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 18,
          height: 11,
          borderRadius: 8,
          borderWidth: 1.5,
          borderColor: hidden ? TEXT_MUTED : PRIMARY,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 3,
            backgroundColor: hidden ? TEXT_MUTED : PRIMARY,
          }}
        />
      </View>
      {hidden && (
        <View
          style={{
            position: "absolute",
            width: 20,
            height: 1.5,
            backgroundColor: TEXT_MUTED,
            transform: [{ rotate: "-30deg" }],
          }}
        />
      )}
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { refreshProfile } = useProfileContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);

      const res = await loginAPI({
        email: email.trim(),
        password: password.trim(),
      });

      console.log("RESPONSE:", res.data);

      const { token, user } = res.data;

      try {
        await saveToken(token);
      } catch (e) {
        console.log("Storage error:", e);
      }

      console.log("User:", user);

      setLoading(false);

      try {
        await refreshProfile();
      } catch (syncErr) {
        console.warn("Đồng bộ hồ sơ sau đăng nhập:", syncErr);
      }

      router.replace("/(tabs)");
    } catch (err: unknown) {
      console.log("FULL ERROR:", err);

      setLoading(false);

      let msg = "Đăng nhập thất bại";
      if (axios.isAxiosError(err)) {
        const apiMsg = err.response?.data?.message;
        if (typeof apiMsg === "string" && apiMsg.trim()) {
          msg = apiMsg;
        } else if (!err.response) {
          msg =
            `Không kết nối được máy chủ (${getApiBaseUrl()}). ` +
            "Kiểm tra: backend đang chạy, IP/URL trong EcoSort-fe/.env (EXPO_PUBLIC_API_URL), " +
            "thiết bị cùng Wi‑Fi, rồi khởi động lại Expo (npx expo start -c).";
        }
      } else if (err instanceof Error && err.message) {
        msg = err.message;
      }

      Alert.alert("Lỗi", msg);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(insets.top, 24),
            paddingBottom: Math.max(insets.bottom, 32),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(onboarding)")
            }
            style={styles.backBtn}
            hitSlop={10}
          >
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <EcoLogo />
        </View>

        {/* Heading */}
        <View style={styles.headingBlock}>
          <Text style={styles.heading}>Đăng nhập vào{"\n"}EcoSoft</Text>
          <Text style={styles.subheading}>
            Chào mừng trở lại! Cùng tiếp tục hành trình xanh nào.
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <InputField
            label="Email"
            placeholder="user@gmail.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            icon={<IconMail />}
          />

          <InputField
            label="Mật khẩu"
            placeholder="Nhập mật khẩu"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPass}
            icon={<IconLock />}
            rightIcon={<IconEye hidden={!showPass} />}
            onRightIconPress={() => setShowPass((v) => !v)}
          />

          {/* Forgot Password */}
          <Pressable
            onPress={() => {}}
            style={{ alignSelf: "flex-end", marginTop: -8, marginBottom: 24 }}
          >
            <Text style={styles.forgotText}>Quên mật khẩu?</Text>
          </Pressable>

          {/* Login Button */}
          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Text>
          </Pressable>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>hoặc</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social Login */}
          <Pressable style={[styles.socialBtn, { backgroundColor: "#f5f5f5" }]}>
            <Text style={{ fontSize: 18, marginRight: 10 }}>🌐</Text>
            <Text style={styles.socialBtnText}>Tiếp tục với Google</Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Chưa có tài khoản? </Text>
          <Pressable
            onPress={() => router.replace("/(auth)/register")}
            hitSlop={8}
          >
            <Text
              style={[styles.footerText, { color: PRIMARY, fontWeight: "700" }]}
            >
              Đăng ký ngay
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 24 },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 36,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: "center",
    alignItems: "center",
  },
  backArrow: {
    fontSize: 26,
    color: TEXT_MAIN,
    lineHeight: 30,
    marginTop: -2,
    marginLeft: -2,
  },

  headingBlock: { marginBottom: 36 },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: TEXT_MAIN,
    lineHeight: 38,
    marginBottom: 10,
  },
  subheading: { fontSize: 15, color: TEXT_MUTED, lineHeight: 22 },

  form: { flex: 1 },

  forgotText: { fontSize: 14, color: PRIMARY, fontWeight: "600" },

  primaryBtn: {
    height: 54,
    backgroundColor: PRIMARY,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: PRIMARY,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: BORDER },
  dividerText: { marginHorizontal: 14, color: TEXT_MUTED, fontSize: 13 },

  socialBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  socialBtnText: { fontSize: 15, fontWeight: "600", color: TEXT_MAIN },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 36,
  },
  footerText: { fontSize: 15, color: TEXT_MUTED },
});
