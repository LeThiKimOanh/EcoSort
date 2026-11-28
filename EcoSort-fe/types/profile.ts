export type UserRole = "user" | "collector";

export type CollectorStatus = "none" | "pending" | "approved" | "rejected";

export interface ProfileData {
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  district: string;
  avatarUrl: string;
  dateOfBirth: string;
  address: string;
  role: UserRole;
  collectorStatus: CollectorStatus;
  /** Lý do từ chối (nếu collectorStatus === "rejected") */
  collectorRejectionReason?: string | null;
}

export interface ProfileMenuItem {
  key: string;
  label: string;
  icon: string;
  action: "view" | "toggle" | "logout";
}

export interface ProfileStatItem {
  key: string;
  label: string;
  value: string;
}

export interface ProfileActivityItem {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
}
