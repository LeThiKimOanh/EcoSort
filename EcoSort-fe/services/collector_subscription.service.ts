import api from "@/constants/api";

export type CollectorPayment = {
  id: number;
  paymentCode: string;
  amount: number;
  amountReceived: number | null;
  status: "CREATED" | "PENDING_CONFIRMATION" | "PAID" | "REJECTED";
  bankTransactionId: string | null;
  receiptUrl: string | null;
  submittedAt: string | null;
  confirmedAt: string | null;
  confirmedBy: string | null;
  rejectionReason: string | null;
  createdAt: string;
};

export type CollectorSubscription = {
  packageName: string;
  status: "TRIAL" | "ACTIVE" | "EXPIRED" | "CANCELLED";
  startsAt: string;
  endsAt: string;
  remainingDays: number;
  renewalPrice: number;
  canRenew: boolean;
  hasPendingPayment: boolean;
  payments: CollectorPayment[];
};

export type CollectorBankDetails = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountHolder: string;
  bankQrUrl: string;
};

export async function getCollectorSubscription(): Promise<CollectorSubscription> {
  const response = await api.get<{ subscription: CollectorSubscription }>(
    "/collector/subscription",
  );
  return response.data.subscription;
}

export async function createCollectorPaymentIntent(): Promise<{
  payment: CollectorPayment;
  bank: CollectorBankDetails;
}> {
  const response = await api.post<{
    payment: CollectorPayment;
    bank: CollectorBankDetails;
  }>("/collector/subscription/payment-intents");
  return response.data;
}

export async function submitCollectorPayment(
  paymentId: number,
  payload: { bankTransactionId?: string; receiptUrl?: string },
): Promise<CollectorPayment> {
  const response = await api.post<{ payment: CollectorPayment }>(
    `/collector/subscription/payments/${paymentId}/submit`,
    payload,
  );
  return response.data.payment;
}
