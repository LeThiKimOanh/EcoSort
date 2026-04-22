import api from "@/constants/api";
import { ProfileData, UserRole } from "@/types/profile";

type ApiProfile = {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  district: string;
  address: string;
  avatarUrl: string;
  role: UserRole;
  collectorStatus: ProfileData["collectorStatus"];
};

function mapApiToProfile(data: ApiProfile): ProfileData {
  return {
    fullName: data.fullName,
    email: data.email,
    phone: data.phone ?? "",
    district: data.district ?? "",
    avatarUrl: data.avatarUrl || "https://i.pravatar.cc/200?u=ecosort",
    dateOfBirth: data.dateOfBirth ?? "",
    address: data.address ?? "",
    role: data.role ?? "user",
    collectorStatus: data.collectorStatus ?? "none",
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
    { newEmail }
  );
  return res.data;
}

export async function requestPhoneChange(newPhone: string) {
  const res = await api.post<{ message: string; expiresInMinutes: number }>(
    "/profile/contact-change/phone/request",
    { newPhone }
  );
  return res.data;
}

export async function verifyContactChange(
  changeType: "email" | "phone",
  otp: string
): Promise<ProfileData> {
  const res = await api.post<{ profile: ApiProfile; message: string }>(
    "/profile/contact-change/verify",
    { changeType, otp }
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
