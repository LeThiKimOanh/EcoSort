import api from "@/constants/api";
import { ProfileData, UserRole } from "@/types/profile";
import { resolveAvatarDisplayUrl } from "@/utils/avatar-display-url";

type ApiProfile = {
  id: string | number;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  district: string;
  address: string;
  avatarUrl?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  collectorStatus: ProfileData["collectorStatus"];
  collectorRejectionReason?: string | null;
};

function pickAvatarRaw(data: ApiProfile): string | null | undefined {
  if (typeof data.avatarUrl === "string") return data.avatarUrl;
  if (typeof data.avatar_url === "string") return data.avatar_url;
  return undefined;
}

function mapApiToProfile(data: ApiProfile): ProfileData {
  return {
    userId: data.id != null ? String(data.id) : undefined,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone ?? "",
    district: data.district ?? "",
    avatarUrl: resolveAvatarDisplayUrl(pickAvatarRaw(data)),
    dateOfBirth: data.dateOfBirth ?? "",
    address: data.address ?? "",
    role: data.role ?? "user",
    collectorStatus: data.collectorStatus ?? "none",
    collectorRejectionReason: data.collectorRejectionReason ?? null,
  };
}

export async function fetchProfile(): Promise<ProfileData> {
  const res = await api.get<ApiProfile>("/profile/me");
  return mapApiToProfile(res.data);
}

export async function updateProfileBasic(payload: {
  fullName?: string;
  dateOfBirth?: string;
  district?: string;
  address?: string;
}): Promise<ProfileData> {
  const res = await api.patch<ApiProfile>("/profile/me", payload);
  return mapApiToProfile(res.data);
}

export async function requestEmailChange(newEmail: string) {
  const res = await api.post<{ message: string; expiresInMinutes: number }>(
    "/profile/contact-change/email/request",
    { newEmail },
  );
  return res.data;
}

export async function requestPhoneChange(newPhone: string) {
  const res = await api.post<{ message: string; expiresInMinutes: number }>(
    "/profile/contact-change/phone/request",
    { newPhone },
  );
  return res.data;
}

export async function verifyContactChange(
  changeType: "email" | "phone",
  otp: string,
): Promise<ProfileData> {
  const res = await api.post<{ profile: ApiProfile; message: string }>(
    "/profile/contact-change/verify",
    { changeType, otp },
  );
  return mapApiToProfile(res.data.profile);
}

export async function uploadAvatar(localUri: string): Promise<ProfileData> {
  const form = new FormData();
  const nameFromUri = localUri.split("/").pop() || "avatar.jpg";
  const ext = nameFromUri.includes(".")
    ? nameFromUri.split(".").pop()?.toLowerCase()
    : "jpg";
  const mime =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  form.append("avatar", {
    uri: localUri,
    name: `avatar.${ext || "jpg"}`,
    type: mime,
  } as unknown as Blob);

  const res = await api.post<ApiProfile>("/profile/avatar", form);
  return mapApiToProfile(res.data);
}
export const getMyProfile = async () => {
  const res = await api.get("/profile/me");

  return res.data;
};

export const getMyStats = async () => {
  const res = await api.get("/profile/stats");

  return res.data;
};
