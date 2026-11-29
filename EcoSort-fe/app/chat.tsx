import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { io, Socket } from "socket.io-client";

import CollectionHeader from "@/components/collection/CollectionHeader";
import { showAppDialog } from "@/components/ui/AppDialog";
import { useProfileContext } from "@/contexts/profile-context";
import {
  ChatMessage,
  ChatMessagesPage,
  ChatStatus,
  getChatMessages,
  getChatSocketUrl,
  uploadChatImage,
} from "@/services/chat.service";
import { COLLECTION } from "@/styles/collection.theme";
import { getToken } from "@/utils/storage";

type SendAcknowledgement =
  | { success: true; data: ChatMessage }
  | { success: false; code: string; message: string };

type ChatMessagePayload =
  | { messageType: "text"; message: string }
  | {
      messageType: "image";
      imageUrl: string;
      cloudinaryPublicId: string;
    }
  | {
      messageType: "location";
      locationLatitude: number;
      locationLongitude: number;
    };

type ServerToClientEvents = {
  "chat:message": (message: ChatMessage) => void;
  "chat:messages_read": (event: {
    readerId: string;
    messages: { id: string; read_at: string }[];
  }) => void;
  "chat:message_revoked": (message: ChatMessage) => void;
  "chat:closed": (event: {
    conversationId: string;
    status: "closed";
    reason?: string;
  }) => void;
};

type ClientToServerEvents = {
  "chat:join": (
    payload: { conversationId: string },
    callback: (
      result:
        | SendAcknowledgement
        | {
            success: true;
            data: { conversationId: string; status: ChatStatus };
          },
    ) => void,
  ) => void;
  "chat:send": (
    payload: ChatMessagePayload & { conversationId: string },
    callback: (result: SendAcknowledgement) => void,
  ) => void;
  "chat:revoke": (
    payload: { conversationId: string; messageId: string },
    callback: (result: SendAcknowledgement) => void,
  ) => void;
};

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const mergeMessages = (
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] => {
  const messages = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()].sort(
    (first, second) =>
      new Date(first.created_at).getTime() -
        new Date(second.created_at).getTime() ||
      first.id.localeCompare(second.id),
  );
};

function getErrorMessage(error: unknown, fallback: string) {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "message" in error.response.data &&
    typeof error.response.data.message === "string"
  ) {
    return error.response.data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export default function ChatScreen() {
  const params = useLocalSearchParams<{
    conversationId?: string | string[];
    participantName?: string | string[];
    postTitle?: string | string[];
  }>();
  const conversationId = Array.isArray(params.conversationId)
    ? params.conversationId[0]
    : params.conversationId;
  const participantName = Array.isArray(params.participantName)
    ? params.participantName[0]
    : params.participantName;
  const postTitle = Array.isArray(params.postTitle)
    ? params.postTitle[0]
    : params.postTitle;
  const { profile } = useProfileContext();
  const [conversation, setConversation] = useState<
    ChatMessagesPage["conversation"] | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(Boolean(conversationId));
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [imagePreviewUri, setImagePreviewUri] = useState<string | null>(null);
  const [fullscreenImageUrl, setFullscreenImageUrl] = useState<string | null>(
    null,
  );
  const [revokingMessageId, setRevokingMessageId] = useState<string | null>(
    null,
  );
  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "disconnected"
  >("connecting");
  const [connectionError, setConnectionError] = useState("");
  const socketRef = useRef<ChatSocket | null>(null);
  const socketJoinedRef = useRef(false);

  useEffect(() => {
    socketJoinedRef.current = false;
    if (!conversationId) {
      showAppDialog(
        "Không tìm thấy phòng chat",
        "Đơn thu gom chưa có phòng chat.",
      );
      return;
    }

    let disposed = false;
    let socket: ChatSocket | null = null;

    const loadHistory = async () => {
      try {
        const page = await getChatMessages(conversationId, { limit: 50 });
        if (disposed) return;
        setConversation(page.conversation);
        setMessages(
          socketJoinedRef.current
            ? page.messages.map((message) =>
                profile.userId &&
                message.sender_id !== profile.userId &&
                !message.read_at
                  ? { ...message, read_at: new Date().toISOString() }
                  : message,
              )
            : page.messages,
        );
        setHasMore(page.pagination.hasMore);
        setUnreadCount(
          socketJoinedRef.current ? 0 : page.conversation.unread_count || 0,
        );
      } catch (error) {
        if (!disposed) {
          showAppDialog(
            "Không tải được cuộc trò chuyện",
            getErrorMessage(error, "Vui lòng thử lại sau."),
          );
        }
      } finally {
        if (!disposed) setLoading(false);
      }
    };

    const connectSocket = async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("Vui lòng đăng nhập lại để sử dụng chat.");
        if (disposed) return;

        socket = io(getChatSocketUrl(), { auth: { token } }) as ChatSocket;
        socketRef.current = socket;

        socket.on("connect", () => {
          setConnectionStatus("connected");
          setConnectionError("");
          socket?.emit("chat:join", { conversationId }, (result) => {
            if (!result.success) {
              setConnectionError(result.message);
              return;
            }
            socketJoinedRef.current = true;
            setUnreadCount(0);
            setConversation((current) =>
              current ? { ...current, unread_count: 0 } : current,
            );
          });
        });
        socket.on("disconnect", () => {
          socketJoinedRef.current = false;
          setConnectionStatus("disconnected");
        });
        socket.on("connect_error", (error) => {
          setConnectionStatus("disconnected");
          setConnectionError(error.message || "Không thể kết nối chat.");
        });
        socket.on("chat:message", (message) => {
          if (message.conversation_id === conversationId) {
            setMessages((current) => mergeMessages(current, [message]));
          }
        });
        socket.on("chat:messages_read", (event) => {
          const readAtById = new Map(
            event.messages.map((message) => [message.id, message.read_at]),
          );
          setMessages((current) =>
            current.map((message) => {
              const readAt = readAtById.get(message.id);
              return readAt ? { ...message, read_at: readAt } : message;
            }),
          );
          if (event.readerId === profile.userId) {
            setUnreadCount(0);
            setConversation((current) =>
              current ? { ...current, unread_count: 0 } : current,
            );
          }
        });
        socket.on("chat:message_revoked", (message) => {
          if (message.conversation_id === conversationId) {
            setMessages((current) => mergeMessages(current, [message]));
          }
        });
        socket.on("chat:closed", (event) => {
          if (event.conversationId !== conversationId) return;
          setConversation((current) =>
            current
              ? {
                  ...current,
                  status: "closed",
                  closed_at: new Date().toISOString(),
                }
              : current,
          );
        });
      } catch (error) {
        if (!disposed) {
          setConnectionStatus("disconnected");
          setConnectionError(
            error instanceof Error ? error.message : "Không thể kết nối chat.",
          );
        }
      }
    };

    void loadHistory();
    void connectSocket();

    return () => {
      disposed = true;
      socketJoinedRef.current = false;
      socket?.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [conversationId, profile.userId]);

  const loadOlderMessages = useCallback(async () => {
    if (!conversationId || !hasMore || loadingOlder || loading) return;
    setLoadingOlder(true);
    try {
      const page = await getChatMessages(conversationId, {
        limit: 50,
        offset: messages.length,
      });
      setMessages((current) => mergeMessages(page.messages, current));
      setHasMore(page.pagination.hasMore);
    } catch (error) {
      showAppDialog(
        "Không tải được tin nhắn cũ",
        getErrorMessage(error, "Vui lòng thử lại."),
      );
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, hasMore, loading, loadingOlder, messages.length]);

  const emitMessage = useCallback(
    (payload: ChatMessagePayload, onSent?: () => void) => {
      if (!conversation || conversation.status !== "active") return;
      const socket = socketRef.current;
      if (!socket?.connected) {
        showAppDialog(
          "Mất kết nối",
          "Đang kết nối lại. Vui lòng thử gửi lại sau.",
        );
        return;
      }

      setSending(true);
      socket.emit(
        "chat:send",
        { conversationId: conversation.id, ...payload },
        (result) => {
          setSending(false);
          if (result.success) {
            setMessages((current) => mergeMessages(current, [result.data]));
            onSent?.();
            return;
          }
          if (result.code === "CHAT_CLOSED") {
            setConversation((current) =>
              current ? { ...current, status: "closed" } : current,
            );
          }
          showAppDialog("Không gửi được tin nhắn", result.message);
        },
      );
    },
    [conversation],
  );

  const sendMessage = useCallback(() => {
    const message = text.trim();
    if (!message || sending) return;
    emitMessage({ message, messageType: "text" }, () => setText(""));
  }, [emitMessage, sending, text]);

  const pickImage = useCallback(
    async (source: "camera" | "library") => {
      if (sending || conversation?.status !== "active") return;
      try {
        const permission =
          source === "camera"
            ? await ImagePicker.requestCameraPermissionsAsync()
            : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          showAppDialog(
            "Cần quyền truy cập",
            source === "camera"
              ? "Hãy cho phép sử dụng máy ảnh để chụp ảnh."
              : "Hãy cho phép truy cập thư viện ảnh để chọn ảnh.",
          );
          return;
        }
        const result =
          source === "camera"
            ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
            : await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
              });
        const imageUri = result.canceled ? undefined : result.assets[0]?.uri;
        if (imageUri) setImagePreviewUri(imageUri);
      } catch (error) {
        showAppDialog(
          "Không mở được hình ảnh",
          getErrorMessage(error, "Vui lòng thử lại sau."),
        );
      }
    },
    [conversation?.status, sending],
  );

  const chooseImage = useCallback(() => {
    showAppDialog("Gửi hình ảnh", "Chụp ảnh mới hoặc chọn ảnh có sẵn.", [
      {
        text: "Chụp ảnh",
        onPress: () => void pickImage("camera"),
      },
      {
        text: "Chọn từ thư viện",
        onPress: () => void pickImage("library"),
      },
      { text: "Hủy", style: "cancel" },
    ]);
  }, [pickImage]);

  const sendPreviewImage = useCallback(async () => {
    if (!imagePreviewUri || sending || conversation?.status !== "active") return;
    try {
      setSending(true);
      const image = await uploadChatImage(imagePreviewUri);
      setSending(false);
      emitMessage({
        messageType: "image",
        imageUrl: image.imageUrl,
        cloudinaryPublicId: image.publicId,
      }, () => setImagePreviewUri(null));
    } catch (error) {
      setSending(false);
      showAppDialog(
        "Không gửi được ảnh",
        getErrorMessage(error, "Vui lòng thử lại sau."),
      );
    }
  }, [conversation?.status, emitMessage, imagePreviewUri, sending]);

  const shareLocation = useCallback(async () => {
    if (sending || conversation?.status !== "active") return;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        showAppDialog(
          "Cần quyền vị trí",
          "Hãy cho phép truy cập vị trí để chia sẻ với người chat.",
        );
        return;
      }

      setSending(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setSending(false);
      emitMessage({
        messageType: "location",
        locationLatitude: location.coords.latitude,
        locationLongitude: location.coords.longitude,
      });
    } catch (error) {
      setSending(false);
      showAppDialog(
        "Không chia sẻ được vị trí",
        getErrorMessage(error, "Vui lòng thử lại sau."),
      );
    }
  }, [conversation?.status, emitMessage, sending]);

  const confirmLocationShare = useCallback(() => {
    showAppDialog(
      "Chia sẻ vị trí hiện tại?",
      "Vị trí của bạn sẽ được gửi trong cuộc trò chuyện và hiển thị trên bản đồ cho người nhận.",
      [
        {
          text: "Đồng ý chia sẻ",
          onPress: () => void shareLocation(),
        },
        { text: "Hủy", style: "cancel" },
      ],
    );
  }, [shareLocation]);

  const callParticipant = useCallback(async () => {
    const phone =
      conversation?.viewer_role === "owner"
        ? conversation.collector_phone
        : conversation?.owner_phone;
    if (!phone) {
      showAppDialog(
        "Không có số điện thoại",
        "Chưa có số điện thoại của người chat.",
      );
      return;
    }
    try {
      await Linking.openURL(`tel:${phone}`);
    } catch {
      showAppDialog(
        "Không thể gọi điện",
        "Thiết bị không thể thực hiện cuộc gọi này.",
      );
    }
  }, [conversation]);

  const revokeMessage = useCallback(
    (message: ChatMessage) => {
      const socket = socketRef.current;
      if (!conversation || !socket?.connected) {
        showAppDialog(
          "Mất kết nối",
          "Đang kết nối lại. Vui lòng thử thu hồi sau.",
        );
        return;
      }

      setRevokingMessageId(message.id);
      socket.emit(
        "chat:revoke",
        { conversationId: conversation.id, messageId: message.id },
        (result) => {
          setRevokingMessageId(null);
          if (!result.success) {
            showAppDialog("Không thu hồi được", result.message);
            return;
          }
          setMessages((current) => mergeMessages(current, [result.data]));
        },
      );
    },
    [conversation],
  );

  const confirmRevokeMessage = useCallback(
    (message: ChatMessage) => {
      showAppDialog(
        "Thu hồi tin nhắn?",
        "Tin nhắn sẽ được gỡ khỏi cuộc trò chuyện của cả hai bên.",
        [
          {
            text: "Thu hồi",
            style: "destructive",
            onPress: () => revokeMessage(message),
          },
          { text: "Hủy", style: "cancel" },
        ],
      );
    },
    [revokeMessage],
  );

  const openSharedLocation = useCallback(async (message: ChatMessage) => {
    if (
      typeof message.location_latitude !== "number" ||
      typeof message.location_longitude !== "number"
    ) {
      return;
    }
    try {
      await Linking.openURL(
        `https://maps.google.com/?q=${message.location_latitude},${message.location_longitude}`,
      );
    } catch {
      showAppDialog(
        "Không mở được bản đồ",
        "Thiết bị không thể mở liên kết vị trí.",
      );
    }
  }, []);

  const reversedMessages = useMemo(() => [...messages].reverse(), [messages]);
  const isClosed = conversation?.status === "closed";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <CollectionHeader
        title="Chat giao dịch"
        subtitle={participantName || postTitle || "Liên hệ thu gom"}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gọi điện cho người chat"
            style={styles.headerAction}
            onPress={() => void callParticipant()}
          >
            <Ionicons name="call-outline" size={18} color={COLLECTION.green} />
          </Pressable>
        }
      />
      <View style={styles.orderRow}>
        <View style={styles.orderHeader}>
          <View style={styles.orderDetails}>
            <Text style={styles.orderTitle} numberOfLines={1}>
              {postTitle || conversation?.post_title || "Đơn thu gom"}
            </Text>
            <Text style={styles.connectionText}>
              {connectionError ||
                (connectionStatus === "connected"
                  ? "Đã kết nối"
                  : connectionStatus === "connecting"
                    ? "Đang kết nối..."
                    : "Đang thử kết nối lại...")}
            </Text>
          </View>
          <View style={styles.orderBadges}>
            {unreadCount > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            ) : null}
            {conversation ? (
              <View
                style={[
                  styles.statusBadge,
                  isClosed ? styles.closedStatusBadge : styles.activeStatusBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    isClosed ? styles.closedStatusText : styles.activeStatusText,
                  ]}
                  numberOfLines={1}
                >
                  {isClosed
                    ? "CLOSED · Đã đóng"
                    : "ACTIVE · Đang hoạt động"}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        <Text style={styles.orderMeta}>
          Số lượng:{" "}
          {conversation?.quantity_value != null
            ? `${conversation.quantity_value}${conversation.quantity_unit ? ` ${conversation.quantity_unit}` : ""}`
            : "Chưa cập nhật"}
        </Text>
        <Text style={styles.orderMeta}>
          Người bán: {conversation?.owner_name || "Chưa cập nhật"}
        </Text>
        <Text style={styles.orderMeta}>
          Người thu gom: {conversation?.collector_name || "Chưa cập nhật"}
        </Text>
        {conversation?.viewer_role === "collector" ? (
          <Text style={styles.orderMeta} numberOfLines={1}>
            Mã đơn: {conversation.post_id}
          </Text>
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 6 : 0}
      >
        {!conversationId ? (
          <View style={styles.center}>
            <Text style={styles.mutedText}>Không tìm thấy phòng chat.</Text>
          </View>
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLLECTION.green} />
            <Text style={styles.mutedText}>Đang tải tin nhắn...</Text>
          </View>
        ) : (
          <FlatList
            inverted
            data={reversedMessages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isMine = item.sender_id === profile.userId;
              return (
                <View
                  style={[
                    styles.messageRow,
                    isMine ? styles.messageRowMine : styles.messageRowOther,
                  ]}
                >
                  <Pressable
                    style={[
                      styles.messageBubble,
                      isMine
                        ? styles.messageBubbleMine
                        : styles.messageBubbleOther,
                    ]}
                    onLongPress={
                      isMine && !item.recalled_at
                        ? () => confirmRevokeMessage(item)
                        : undefined
                    }
                    disabled={revokingMessageId === item.id}
                  >
                    {item.recalled_at ? (
                      <Text style={styles.recalledText}>
                        Tin nhắn đã được thu hồi
                      </Text>
                    ) : item.message_type === "image" && item.image_url ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Xem ảnh toàn màn hình"
                        onPress={() => setFullscreenImageUrl(item.image_url)}
                      >
                        <Image
                          source={{ uri: item.image_url }}
                          style={styles.messageImage}
                          resizeMode="cover"
                        />
                      </Pressable>
                    ) : item.message_type === "location" &&
                      typeof item.location_latitude === "number" &&
                      typeof item.location_longitude === "number" ? (
                      <View style={styles.locationCard}>
                        <Text
                          style={[
                            styles.locationTitle,
                            isMine && styles.locationTitleMine,
                          ]}
                        >
                          Vị trí được chia sẻ
                        </Text>
                        <View style={styles.locationMapFrame}>
                          <MapView
                            style={styles.locationMap}
                            initialRegion={{
                              latitude: item.location_latitude,
                              longitude: item.location_longitude,
                              latitudeDelta: 0.008,
                              longitudeDelta: 0.008,
                            }}
                            rotateEnabled={false}
                            pitchEnabled={false}
                            toolbarEnabled={false}
                          >
                            <Marker
                              coordinate={{
                                latitude: item.location_latitude,
                                longitude: item.location_longitude,
                              }}
                              title="Vị trí được chia sẻ"
                            />
                          </MapView>
                        </View>
                        <Pressable
                          style={styles.openMapButton}
                          onPress={() => void openSharedLocation(item)}
                        >
                          <Text style={styles.openMapText}>Mở bản đồ</Text>
                          <Ionicons
                            name="open-outline"
                            size={15}
                            color={isMine ? "#D5F2E5" : COLLECTION.green}
                          />
                        </Pressable>
                      </View>
                    ) : item.message ? (
                      <Text
                        style={[
                          styles.messageText,
                          isMine
                            ? styles.messageTextMine
                            : styles.messageTextOther,
                        ]}
                      >
                        {item.message}
                      </Text>
                    ) : null}
                    <View style={styles.messageFooter}>
                      <Text
                        style={[
                          styles.messageTime,
                          isMine
                            ? styles.messageTimeMine
                            : styles.messageTimeOther,
                        ]}
                      >
                        {new Date(item.created_at).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                      {isMine && !item.recalled_at ? (
                        <Text style={styles.readStatus}>
                          {item.read_at ? "Đã xem" : "Đã gửi"}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                </View>
              );
            }}
            onEndReached={() => void loadOlderMessages()}
            onEndReachedThreshold={0.2}
            ListFooterComponent={
              loadingOlder ? (
                <ActivityIndicator
                  style={styles.olderLoader}
                  color={COLLECTION.green}
                />
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={30}
                  color={COLLECTION.soft}
                />
                <Text style={styles.mutedText}>Chưa có tin nhắn nào.</Text>
              </View>
            }
            contentContainerStyle={[
              styles.messageList,
              messages.length === 0 && styles.emptyList,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}

        {isClosed ? (
          <View style={styles.closedNotice}>
            <Ionicons
              name="lock-closed-outline"
              size={17}
              color={COLLECTION.muted}
            />
            <Text style={styles.closedNoticeText}>
              Giao dịch đã kết thúc. Bạn chỉ có thể xem lại lịch sử chat.
            </Text>
          </View>
        ) : (
          <View style={styles.composer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gửi hình ảnh"
              style={[
                styles.attachmentButton,
                (sending || conversation?.status !== "active") &&
                  styles.attachmentButtonDisabled,
              ]}
              disabled={sending || conversation?.status !== "active"}
              onPress={chooseImage}
            >
              <Ionicons
                name="image-outline"
                size={20}
                color={COLLECTION.green}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chia sẻ vị trí"
              style={[
                styles.attachmentButton,
                (sending || conversation?.status !== "active") &&
                  styles.attachmentButtonDisabled,
              ]}
              disabled={sending || conversation?.status !== "active"}
              onPress={confirmLocationShare}
            >
              <Ionicons
                name="location-outline"
                size={20}
                color={COLLECTION.green}
              />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Nhập tin nhắn..."
              placeholderTextColor={COLLECTION.soft}
              style={styles.input}
              multiline
              maxLength={5000}
              editable={conversation?.status === "active"}
              onSubmitEditing={sendMessage}
              blurOnSubmit={false}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gửi tin nhắn"
              style={({ pressed }) => [
                styles.sendButton,
                (!text.trim() ||
                  sending ||
                  conversation?.status !== "active") &&
                  styles.sendButtonDisabled,
                pressed && styles.sendButtonPressed,
              ]}
              disabled={
                !text.trim() || sending || conversation?.status !== "active"
              }
              onPress={sendMessage}
            >
              {sending ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Ionicons name="send" size={18} color="#fff" />
              )}
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
      <Modal
        visible={Boolean(imagePreviewUri)}
        animationType="fade"
        onRequestClose={() => {
          if (!sending) setImagePreviewUri(null);
        }}
        statusBarTranslucent
      >
        <SafeAreaView style={styles.imagePreviewModal} edges={["top", "bottom"]}>
          <View style={styles.imagePreviewHeader}>
            <Text style={styles.imagePreviewTitle}>Xem trước ảnh</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng xem trước"
              style={styles.imageModalClose}
              disabled={sending}
              onPress={() => setImagePreviewUri(null)}
            >
              <Ionicons name="close" size={25} color="#fff" />
            </Pressable>
          </View>
          {imagePreviewUri ? (
            <Image
              source={{ uri: imagePreviewUri }}
              style={styles.imagePreviewImage}
              resizeMode="contain"
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gửi ảnh"
            style={[styles.imageSendButton, sending && styles.imageSendDisabled]}
            disabled={sending}
            onPress={() => void sendPreviewImage()}
          >
            {sending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
            <Text style={styles.imageSendText}>
              {sending ? "Đang gửi..." : "Gửi"}
            </Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={Boolean(fullscreenImageUrl)}
        animationType="fade"
        onRequestClose={() => setFullscreenImageUrl(null)}
        statusBarTranslucent
      >
        <SafeAreaView style={styles.fullscreenViewer} edges={["top", "bottom"]}>
          {fullscreenImageUrl ? (
            <Image
              source={{ uri: fullscreenImageUrl }}
              style={styles.fullscreenImage}
              resizeMode="contain"
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng ảnh"
            style={[styles.imageModalClose, styles.fullscreenClose]}
            onPress={() => setFullscreenImageUrl(null)}
          >
            <Ionicons name="close" size={25} color="#fff" />
          </Pressable>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLLECTION.bg },
  orderRow: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLLECTION.surface,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    gap: 5,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  orderDetails: { flex: 1, minWidth: 0 },
  orderBadges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  orderTitle: { color: COLLECTION.text, fontSize: 13, fontWeight: "800" },
  connectionText: { marginTop: 3, color: COLLECTION.muted, fontSize: 11 },
  orderMeta: { color: COLLECTION.muted, fontSize: 11 },
  statusBadge: {
    maxWidth: 154,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 18,
  },
  activeStatusBadge: { backgroundColor: COLLECTION.greenPale },
  closedStatusBadge: { backgroundColor: COLLECTION.borderLight },
  statusText: { fontSize: 10, fontWeight: "800", textAlign: "center" },
  activeStatusText: { color: COLLECTION.green },
  closedStatusText: { color: COLLECTION.muted },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DC2626",
  },
  unreadBadgeText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  headerAction: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: COLLECTION.greenPale,
  },
  keyboardArea: { flex: 1, marginTop: 10 },
  messageList: { paddingHorizontal: 16, paddingVertical: 12, flexGrow: 1 },
  emptyList: { justifyContent: "center" },
  messageRow: { width: "100%", marginVertical: 4, flexDirection: "row" },
  messageRowMine: { justifyContent: "flex-end" },
  messageRowOther: { justifyContent: "flex-start" },
  messageBubble: {
    maxWidth: "90%",
    minWidth: 70,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 6,
  },
  messageBubbleMine: {
    backgroundColor: COLLECTION.green,
    borderBottomRightRadius: 5,
  },
  messageBubbleOther: {
    backgroundColor: COLLECTION.surface,
    borderColor: COLLECTION.border,
    borderWidth: 1,
    borderBottomLeftRadius: 5,
  },
  messageText: { fontSize: 14, lineHeight: 20 },
  messageTextMine: { color: "#fff" },
  messageTextOther: { color: COLLECTION.text },
  recalledText: { color: COLLECTION.muted, fontSize: 13, fontStyle: "italic" },
  messageImage: { width: 220, height: 190, borderRadius: 10, marginBottom: 5 },
  locationCard: { width: 240, maxWidth: "100%", gap: 7 },
  locationTitle: { color: COLLECTION.greenDark, fontSize: 13, fontWeight: "800" },
  locationTitleMine: { color: "#fff" },
  locationMapFrame: {
    width: "100%",
    height: 185,
    overflow: "hidden",
    borderRadius: 12,
  },
  locationMap: { flex: 1 },
  openMapButton: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  openMapText: { color: COLLECTION.green, fontSize: 12, fontWeight: "800" },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    marginTop: 3,
  },
  messageTime: { fontSize: 10 },
  messageTimeMine: { color: "#D5F2E5" },
  messageTimeOther: { color: COLLECTION.muted },
  readStatus: { color: "#D5F2E5", fontSize: 10, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  mutedText: { color: COLLECTION.muted, fontSize: 13 },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 24,
  },
  olderLoader: { marginVertical: 12 },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: COLLECTION.bg,
    borderTopWidth: 1,
    borderTopColor: COLLECTION.border,
  },
  attachmentButton: {
    width: 38,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  attachmentButtonDisabled: { opacity: 0.4 },
  imagePreviewModal: {
    flex: 1,
    backgroundColor: "#090B0A",
    paddingHorizontal: 16,
  },
  imagePreviewHeader: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  imagePreviewTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  imagePreviewImage: { flex: 1, width: "100%" },
  imageSendButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginVertical: 12,
    borderRadius: 14,
    backgroundColor: COLLECTION.green,
  },
  imageSendDisabled: { opacity: 0.65 },
  imageSendText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  fullscreenViewer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },
  fullscreenClose: {
    position: "absolute",
    top: 8,
    right: 12,
    zIndex: 10,
    elevation: 10,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.65)",
  },
  imageModalClose: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  fullscreenImage: { flex: 1, width: "100%" },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLLECTION.text,
    backgroundColor: COLLECTION.surface,
    borderWidth: 1,
    borderColor: COLLECTION.border,
    borderRadius: 22,
    fontSize: 14,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.green,
  },
  sendButtonDisabled: { opacity: 0.45 },
  sendButtonPressed: { transform: [{ scale: 0.96 }] },
  closedNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLLECTION.surface,
    borderTopWidth: 1,
    borderTopColor: COLLECTION.border,
  },
  closedNoticeText: {
    flex: 1,
    color: COLLECTION.muted,
    fontSize: 12,
    textAlign: "center",
  },
});
