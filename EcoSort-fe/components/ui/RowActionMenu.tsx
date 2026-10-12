import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Props = {
  onDelete: () => void | Promise<void>;
  deleteLabel?: string;
  title?: string;
  message?: string;
};

export default function RowActionMenu({
  onDelete,
  deleteLabel = "Xóa khỏi lịch sử",
  title = "Xóa khỏi lịch sử?",
  message = "Mục này sẽ được ẩn khỏi danh sách của bạn. Bạn có thể không xem lại sau khi xóa.",
}: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirmDelete = () => {
    setOpen(false);
    Alert.alert(title, message, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            setBusy(true);
            await onDelete();
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <>
      <Pressable
        style={styles.trigger}
        onPress={() => setOpen(true)}
        hitSlop={8}
        disabled={busy}
      >
        <Ionicons name="ellipsis-vertical" size={18} color="#64748B" />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Pressable
              style={styles.option}
              onPress={confirmDelete}
            >
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
              <Text style={styles.optionDanger}>{deleteLabel}</Text>
            </Pressable>
            <Pressable
              style={styles.optionCancel}
              onPress={() => setOpen(false)}
            >
              <Text style={styles.cancelText}>Đóng</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  optionDanger: {
    fontSize: 16,
    fontWeight: "600",
    color: "#DC2626",
  },
  optionCancel: {
    paddingVertical: 16,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#64748B",
  },
});
