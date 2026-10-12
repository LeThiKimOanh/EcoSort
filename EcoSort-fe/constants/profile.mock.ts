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
      key: "darkmode",
      label: "Chế độ tối",
      icon: "moon-outline",
      action: "toggle",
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
      key: "pickup",
      label: "Yêu cầu thu gom",
      icon: "archive-outline",
      action: "view",
    },
    {
      key: "darkmode",
      label: "Chế độ tối",
      icon: "moon-outline",
      action: "toggle",
    },
    {
      key: "logout",
      label: "Đăng xuất",
      icon: "log-out-outline",
      action: "logout",
    },
    {
      key: "post-history",
      label: "Lịch sử bài đăng",
      icon: "time-outline",
      action: "view",
    },
    {
      key: "scan-history",
      label: "Lịch sử phân loại AI",
      icon: "scan-outline",
      action: "view",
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

export const ACTIVITY_BY_ROLE: Record<UserRole, ProfileActivityItem[]> = {
  user: [
    {
      key: "scan-history",
      title: "Lịch sử phân loại AI",
      subtitle: "Xem kết quả phân loại, độ tin cậy và hướng dẫn xử lý.",
      icon: "scan-outline",
    },
    {
      key: "pickup-my-posts",
      title: "Bài đăng thu gom của tôi",
      subtitle: "Theo dõi trạng thái chờ nhận, đang thu gom, đã hoàn tất.",
      icon: "newspaper-outline",
    },

    {
      key: "collector-request",
      title: "Đăng ký trở thành người thu gom",
      subtitle: "Gửi yêu cầu để hệ thống web admin duyệt.",
      icon: "person-add-outline",
    },
    {
      key: "post-history",
      title: "Lịch sử bài đăng",
      subtitle: "Xem lại các bài đăng thu gom bạn đã tạo và kết quả của chúng.",
      icon: "time-outline",
    },
  ],
  collector: [
    {
      key: "collector-requests",
      title: "Yêu cầu thu gom gần bạn",
      subtitle: "Xem danh sách người dùng cần thu gom trong khu vực.",
      icon: "location-outline",
    },
    {
      key: "collector-transactions",
      title: "Lịch sử giao dịch thu gom",
      subtitle: "Quản lý đơn đã nhận, thời gian và trạng thái hoàn tất.",
      icon: "receipt-outline",
    },
    {
      key: "collector-performance",
      title: "Hiệu suất thu gom",
      subtitle: "Theo dõi tỉ lệ hoàn tất và điểm đánh giá từ người dùng.",
      icon: "bar-chart-outline",
    },
    {
      key: "collector-revoke",
      title: "Yêu cầu hủy tư cách thu gom",
      subtitle: "Gửi đơn xin hủy tư cách và theo dõi trạng thái xét duyệt.",
      icon: "person-remove-outline",
    },
    {
      key: "post-history",
      title: "Lịch sử bài đăng",
      subtitle: "Xem lại các bài đăng thu gom bạn đã tạo và kết quả của chúng.",
      icon: "time-outline",
    },
  ],
};
