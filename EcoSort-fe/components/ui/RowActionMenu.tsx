import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { showAppDialog } from "@/components/ui/AppDialog";
import { Ionicons } from "@expo/vector-icons";
import { COLLECTION } from "@/styles/collection.theme";

type Props = {
  onDelete: () => void | Promise<void>;
  deleteLabel?: string;
  confirmText?: string;
  cancelText?: string;
  confirmStyle?: "default" | "destructive";
  title?: string;
  dialogTitle?: string;
  message?: string;
};

export default function RowActionMenu({
  onDelete,
  deleteLabel = "Xóa khỏi lịch sử",
  confirmText = "Xóa",
  cancelText = "Hủy",
  confirmStyle = "destructive",
  title = "Xóa khỏi lịch sử?",
  dialogTitle,
  message = "Mục này sẽ được ẩn khỏi danh sách của bạn. Bạn có thể không xem lại sau khi xóa.",
}: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirmDelete = () => {
    setOpen(false);
    showAppDialog(dialogTitle ?? title, message, [
      { text: cancelText, style: "cancel" },
      {
        text: confirmText,
        style: confirmStyle,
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
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable style={styles.dangerBtn} onPress={confirmDelete}>
              <Text style={styles.dangerBtnText}>{deleteLabel}</Text>
            </Pressable>
            <Pressable
              style={styles.quietBtn}
              onPress={() => setOpen(false)}
            >
              <Text style={styles.quietBtnText}>Đóng</Text>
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
    backgroundColor: "rgba(23, 60, 45, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLLECTION.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 10,
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 4,
    backgroundColor: COLLECTION.border,
    marginBottom: 8,
  },
  sheetTitle: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    marginBottom: 8,
  },
  dangerBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.danger,
  },
  dangerBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  quietBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLLECTION.greenPale,
  },
  quietBtnText: {
    color: COLLECTION.greenDark,
    fontSize: 15,
    fontWeight: "800",
  },
});
