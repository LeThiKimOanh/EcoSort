import api, { getApiBaseUrl } from "@/constants/api";
import { uploadImageAsset } from "@/services/upload.service";

export type ChatStatus = "active" | "closed";

export type ChatConversation = {
  conversation_id: string;
  offer_id: string;
  status: ChatStatus;
  created_at: string;
  closed_at: string | null;
  post_id: string;
  post_title: string;
  waste_type: string | null;
  quantity_value: number | string | null;
  quantity_unit: string | null;
  owner_name: string;
  owner_phone: string | null;
  collector_name: string;
  collector_phone: string | null;
  viewer_role: "owner" | "collector";
  unread_count: number;
  participant_id: string;
  participant_name: string;
  participant_avatar_url: string | null;
  last_message: string | null;
  last_message_type: "text" | "image" | "location" | null;
  last_image_url: string | null;
  last_sender_id: string | null;
  last_message_at: string | null;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar_url: string | null;
  message: string | null;
  message_type: "text" | "image" | "location";
  image_url: string | null;
  cloudinary_public_id: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  read_at: string | null;
  recalled_at: string | null;
  created_at: string;
};

export type ChatConversationDetails = {
  id: string;
  offer_id: string;
  status: ChatStatus;
  created_at: string;
  closed_at: string | null;
  post_title: string;
  waste_type: string | null;
  post_id: string;
  quantity_value: number | string | null;
  quantity_unit: string | null;
  owner_name: string;
  owner_phone: string | null;
  collector_name: string;
  collector_phone: string | null;
  viewer_role: "owner" | "collector";
  unread_count: number;
};

export type ChatMessagesPage = {
  conversation: ChatConversationDetails;
  messages: ChatMessage[];
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
};

export async function getUnreadChatCounts() {
  const response = await api.get<{ success: boolean; data: Record<string, number> }>(
    "/chats/unread-counts",
  );
  return response.data.data || {};
}

export async function getChatConversations() {
  const response = await api.get<{ success: boolean; data: ChatConversation[] }>(
    "/chats",
  );
  return response.data.data;
}

export async function ensureChatConversation(postId: string) {
  const response = await api.post<{ success: boolean; data: ChatConversation }>(
    "/chats/ensure",
    { postId },
  );
  return response.data.data;
}

export async function getChatMessages(
  conversationId: string,
  options: { limit?: number; offset?: number } = {},
) {
  const response = await api.get<{ success: boolean; data: ChatMessagesPage }>(
    `/chats/${encodeURIComponent(conversationId)}/messages`,
    { params: options },
  );
  return response.data.data;
}

export async function uploadChatImage(imageUri: string) {
  const asset = await uploadImageAsset(imageUri);
  if (!asset.imageUrl || !asset.publicId) {
    throw new Error("Không nhận được thông tin ảnh từ máy chủ.");
  }
  return asset;
}

export function getChatSocketUrl() {
  return getApiBaseUrl().replace(/\/api\/?$/i, "");
}
