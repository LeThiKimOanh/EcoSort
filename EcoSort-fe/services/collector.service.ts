import api from "@/constants/api";

import type { ProfileData } from "@/types/profile";

type ApiProfile = {
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string | null;
  avatar_url?: string | null;
  district?: string;
  dateOfBirth?: string;
  address?: string;
  role: ProfileData["role"];
  collectorStatus: ProfileData["collectorStatus"];
  collectorRejectionReason?: string | null;
};

function mapMiniProfile(raw: ApiProfile): ProfileData {
  return {
    fullName: raw.fullName,
    email: raw.email,
    phone: raw.phone ?? "",
    district: raw.district ?? "",
    avatarUrl: raw.avatarUrl || raw.avatar_url || "",
    dateOfBirth: raw.dateOfBirth ?? "",
    address: raw.address ?? "",
    role: raw.role ?? "user",
    collectorStatus: raw.collectorStatus ?? "none",
    collectorRejectionReason: raw.collectorRejectionReason ?? null,
  };
}

export type CollectorApplicationDto = {
  id: number;
  status: string;
  vehicleType: string | null;
  serviceArea: string | null;
  acceptedCategoryIds: unknown;
  notes: string | null;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export async function submitCollectorRequest(payload: {
  vehicleType: string;
  serviceArea: string;
  acceptedCategoryIds: number[];
  notes?: string;
}): Promise<ProfileData> {
  const res = await api.post<{ profile: ApiProfile; message: string }>(
    "/collector/request",
    {
      vehicleType: payload.vehicleType,
      serviceArea: payload.serviceArea,
      acceptedCategoryIds: payload.acceptedCategoryIds,
      notes: payload.notes ?? "",
    },
  );
  return mapMiniProfile(res.data.profile);
}

export async function getMyCollectorApplication(): Promise<CollectorApplicationDto | null> {
  const res = await api.get<{ application: CollectorApplicationDto | null }>(
    "/collector/my-application",
  );
  return res.data.application ?? null;
}
