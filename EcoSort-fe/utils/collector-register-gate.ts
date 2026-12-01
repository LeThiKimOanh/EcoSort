import { showAppDialog } from "@/components/ui/AppDialog";
import type { ProfileData } from "@/types/profile";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+84|84|0)[0-9]{9,10}$/;

type RouterLike = {
  push: (href: "/collector-register" | "/(tabs)/profile/edit") => void;
};

export function isPersonalProfileComplete(profile: ProfileData) {
  const phone = String(profile.phone || "").replace(/\s/g, "");
  return (
    String(profile.fullName || "").trim().length >= 2 &&
    EMAIL_RE.test(String(profile.email || "").trim()) &&
    PHONE_RE.test(phone) &&
    String(profile.dateOfBirth || "").trim().length > 0 &&
    String(profile.district || "").trim().length > 0 &&
    String(profile.address || "").trim().length > 0
  );
}

export function openCollectorRegister(
  router: RouterLike,
  profile: ProfileData,
  remoteLoaded = true,
) {
  if (!remoteLoaded) return;
  if (profile.collectorStatus !== "pending" && !isPersonalProfileComplete(profile)) {
    showAppDialog(
      "Chưa đủ thông tin cá nhân",
      "Bạn chưa cập nhật đầy đủ thông tin cá nhân cần thiết. Để có thể gửi đơn đăng kí, vui lòng hoàn thiện thông tin cá nhân trong hồ sơ.",
      [
        {
          text: "OK",
          onPress: () => router.push("/(tabs)/profile/edit"),
        },
      ],
    );
    return;
  }
  router.push("/collector-register");
}
