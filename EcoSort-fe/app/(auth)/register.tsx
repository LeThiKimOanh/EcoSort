import { router } from "expo-router";
import { useState } from "react";
import { registerAPI } from "../../services/auth.service";

import {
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

function IconUser() {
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
          width: 10,
          height: 10,
          borderRadius: 5,
          borderWidth: 1.5,
          borderColor: TEXT_MUTED,
          marginBottom: 2,
        }}
      />
      <View
        style={{
          width: 16,
          height: 7,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: TEXT_MUTED,
        }}
      />
    </View>
  );
}

function IconPhone() {
  return (
    <View
      style={{
        width: 14,
        height: 20,
        borderRadius: 3,
        borderWidth: 1.5,
        borderColor: TEXT_MUTED,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 2,
      }}
    >
      <View
        style={{
          width: 4,
          height: 4,
          borderRadius: 2,
          backgroundColor: TEXT_MUTED,
        }}
      />
    </View>
  );
}

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      setLoading(true);

      if (!name || !email || !password || !phone) {
        Alert.alert("Lỗi", "Vui lòng nhập đầy đủ thông tin");
        setLoading(false);
        return;
      }

      const res = await registerAPI({
        full_name: name,
        email,
        phone,
        password,
      });

      setLoading(false);

      Alert.alert("Thành công", "Vui lòng nhập mã xác thực:");

      router.replace({
        pathname: "/(auth)/verify-otp",
        params: { email },
      });
    } catch (err: any) {
      setLoading(false);

      Alert.alert("Lỗi", err.response?.data?.message || "Đăng ký thất bại");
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
            onPress={() => router.replace("/(auth)/login")}
            style={styles.backBtn}
            hitSlop={10}
          >
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <EcoLogo />
        </View>

        {/* Heading */}
        <View style={styles.headingBlock}>
          <Text style={styles.heading}>Tham gia cùng{"\n"}EcoSoft</Text>
          <Text style={styles.subheading}>
            Đăng ký ngay và bắt đầu hành trình xanh cùng chúng tôi.
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <InputField
            label="Họ và tên"
            placeholder="Nguyễn Văn A"
            value={name}
            onChangeText={setName}
            icon={<IconUser />}
          />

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

          <InputField
            label="Số điện thoại"
            placeholder="0901 234 567"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            icon={<IconPhone />}
          />

          {/* Register Button */}
          <Pressable
            onPress={handleRegister}
            disabled={loading}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.85 },
              { marginTop: 8 },
            ]}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? "Đang đăng ký..." : "Đăng ký"}
            </Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Đã có tài khoản? </Text>
          <Pressable
            onPress={() => router.replace("/(auth)/login")}
            hitSlop={8}
          >
            <Text
              style={[styles.footerText, { color: PRIMARY, fontWeight: "700" }]}
            >
              Đăng nhập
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

  headingBlock: { marginBottom: 32 },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: TEXT_MAIN,
    lineHeight: 38,
    marginBottom: 10,
  },
  subheading: { fontSize: 15, color: TEXT_MUTED, lineHeight: 22 },

  form: { flex: 1 },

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

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 36,
  },
  footerText: { fontSize: 15, color: TEXT_MUTED },
});
