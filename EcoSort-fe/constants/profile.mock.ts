import {
  ProfileActivityItem,
  ProfileData,
  ProfileMenuItem,
  ProfileStatItem,
  UserRole,
} from "@/types/profile";

export const PROFILE_MOCK: Record<UserRole, ProfileData> = {
  user: {
    fullName: "Fajar Firmansyah",
    email: "fajar092@gmail.com",
    phone: "089885000912",
    district: "Cibungbulang, Bogor",
    avatarUrl: "https://i.pravatar.cc/200?img=12",
    dateOfBirth: "01 March 2004",
    address: "Jl. Sudirman 123, Kecamatan Cibungbulang, Desa Cibatok",
    role: "user",
    collectorStatus: "none",
    collectorRejectionReason: null,
  },
  collector: {
    fullName: "Fajar Firmansyah",
    email: "collector.fajar@gmail.com",
    phone: "089885000912",
    district: "Cibungbulang, Bogor",
    avatarUrl: "https://i.pravatar.cc/200?img=12",
    dateOfBirth: "01 March 2004",
    address: "Jl. Sudirman 123, Kecamatan Cibungbulang, Desa Cibatok",
    role: "collector",
    collectorStatus: "approved",
    collectorRejectionReason: null,
  },
};

export const MENU_BY_ROLE: Record<UserRole, ProfileMenuItem[]> = {
  user: [
    {
      key: "edit",
      label: "Chỉnh sửa hồ sơ",
      icon: "create-outline",
      action: "view",
    },
    {
      key: "notification",
      label: "Thông báo",
      icon: "notifications-outline",
      action: "view",
    },
    {
      key: "support",
      label: "Liên hệ tổng đài hỗ trợ",
      icon: "headset-outline",
      action: "view",
    },
    {
      key: "logout",
      label: "Đăng xuất",
      icon: "log-out-outline",
      action: "logout",
    },
  ],
  collector: [
    {
      key: "edit",
      label: "Chỉnh sửa hồ sơ",
      icon: "create-outline",
      action: "view",
    },
    {

      key: "collector-subscription",
      label: "Quản lý gói dịch vụ",
      icon: "card-outline",
      action: "view",
    },
    {
      key: "notification",
      label: "Thông báo",
      icon: "notifications-outline",
      action: "view",
    },
    {
      key: "support",
      label: "Liên hệ tổng đài hỗ trợ",
      icon: "headset-outline",
      action: "view",
    },
    {
      key: "logout",
      label: "Đăng xuất",
      icon: "log-out-outline",
      action: "logout",
    },
  ],
};

export const STATS_BY_ROLE: Record<UserRole, ProfileStatItem[]> = {
  user: [
    { key: "ai-scans", label: "Lần phân loại AI", value: "64" },
    { key: "green-score", label: "Điểm xanh", value: "1,280" },
    { key: "pickup-posts", label: "Bài đăng thu gom", value: "12" },
  ],
  collector: [
    { key: "received", label: "Yêu cầu đã nhận", value: "34" },
    { key: "completed", label: "Hoàn tất", value: "28" },
    { key: "rating", label: "Đánh giá", value: "4.8/5" },
  ],
};

const SCAN_HISTORY_ACTIVITY: ProfileActivityItem = {
  key: "scan-history",
  title: "Lịch sử phân loại AI",
  subtitle: "Xem kết quả phân loại, độ tin cậy và hướng dẫn xử lý.",
  icon: "scan-outline",
};

export const ACTIVITY_BY_ROLE: Record<UserRole, ProfileActivityItem[]> = {
  user: [SCAN_HISTORY_ACTIVITY],
  collector: [SCAN_HISTORY_ACTIVITY],
};
