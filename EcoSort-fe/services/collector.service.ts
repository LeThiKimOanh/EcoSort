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
  serviceLat: number;
  serviceLng: number;
  serviceDiameterKm: number;
  acceptedCategoryIds: number[];
  notes?: string;
}): Promise<ProfileData> {
  const res = await api.post<{ profile: ApiProfile; message: string }>(
    "/collector/request",
    {
      vehicleType: payload.vehicleType,
      serviceArea: payload.serviceArea,
      serviceLat: payload.serviceLat,
      serviceLng: payload.serviceLng,
      serviceDiameterKm: payload.serviceDiameterKm,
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

export type RevokeRequestDto = {
  id: number;
  status: "pending" | "approved" | "rejected" | "revoked_by_admin";
  reason: string;
  contactNote: string | null;
  pendingOrdersConfirm: boolean;
  additionalInfo: string | null;
  adminNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export async function submitRevokeRequest(payload: {
  reason: string;
  contactNote?: string;
  pendingOrdersConfirm: boolean;
  additionalInfo?: string;
}): Promise<RevokeRequestDto> {
  const res = await api.post<{ success: boolean; data: RevokeRequestDto }>(
    "/collector/revoke-request",
    payload,
  );
  return res.data.data;
}

export type RevokeLockInfo = {
  isLocked: boolean;
  lockedUntil: string | null;
  rejectionCount: number;
  maxRejections: number;
  message: string | null;
};

export type RevokeStatusResponse = {
  success: boolean;
  request: RevokeRequestDto | null;
  lock: RevokeLockInfo;
  canResubmit: boolean;
};

export const REVOKE_LOCK_MESSAGE =
  "Bạn đã bị khóa quyền gửi yêu cầu do đã gửi quá 3 lần cho phép, quyền gửi yêu cầu sẽ được gửi lại sau 24 giờ";

function mapRevokeRequest(raw: Record<string, unknown> | null | undefined): RevokeRequestDto | null {
  if (!raw || typeof raw !== "object") return null;
  const status = raw.status;
  if (
    status !== "pending" &&
    status !== "approved" &&
    status !== "rejected" &&
    status !== "revoked_by_admin"
  ) {
    return null;
  }
  return {
    id: Number(raw.id),
    status,
    reason: String(raw.reason ?? ""),
    contactNote: (raw.contactNote ?? raw.contact_note ?? null) as string | null,
    pendingOrdersConfirm: Boolean(raw.pendingOrdersConfirm ?? raw.pending_orders_confirm),
    additionalInfo: (raw.additionalInfo ?? raw.additional_info ?? null) as string | null,
    adminNote: (raw.adminNote ?? raw.admin_note ?? null) as string | null,
    reviewedBy: (raw.reviewedBy ?? raw.reviewed_by ?? null) as string | null,
    reviewedAt: (raw.reviewedAt ?? raw.reviewed_at ?? null) as string | null,
    createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
  };
}

export async function getMyRevokeStatus(): Promise<RevokeStatusResponse> {
  const res = await api.get<{
    success: boolean;
    request?: RevokeRequestDto | Record<string, unknown> | null;
    data?: RevokeRequestDto | Record<string, unknown> | null;
    lock?: RevokeLockInfo;
    canResubmit?: boolean;
  }>("/collector/my-revoke-request");

  const body = res.data;
  const rawRequest = body.request ?? body.data ?? null;

  return {
    success: Boolean(body.success),
    request: mapRevokeRequest(
      rawRequest as Record<string, unknown> | null,
    ),
    lock: body.lock ?? {
      isLocked: false,
      lockedUntil: null,
      rejectionCount: 0,
      maxRejections: 3,
      message: null,
    },
    canResubmit: Boolean(body.canResubmit),
  };
}

/** @deprecated dùng getMyRevokeStatus */
export async function getMyRevokeRequest(): Promise<RevokeRequestDto | null> {
  const status = await getMyRevokeStatus();
  return status.request ?? null;
}
