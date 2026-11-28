import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLLECTION } from "@/styles/collection.theme";

export type AppDialogButton = {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};

type DialogRequest = {
  id: number;
  title: string;
  message?: string;
  buttons: AppDialogButton[];
};

let openDialog: ((request: DialogRequest | null) => void) | null = null;
let replaced = false;

export function showAppDialog(
  title: string,
  message?: string,
  buttons?: AppDialogButton[],
) {
  replaced = true;
  const next: DialogRequest = {
    id: Date.now(),
    title,
    message,
    buttons: buttons?.length
      ? buttons
      : [{ text: "Đóng", style: "cancel" }],
  };
  openDialog?.(next);
}

export function AppDialogHost() {
  const insets = useSafeAreaInsets();
  const [request, setRequest] = useState<DialogRequest | null>(null);

  useEffect(() => {
    openDialog = setRequest;
    return () => {
      openDialog = null;
    };
  }, []);

  const run = (button?: AppDialogButton) => {
    replaced = false;
    button?.onPress?.();
    if (!replaced) setRequest(null);
  };

  if (!request) return null;

  const cancelButton =
    request.buttons.find((button) => button.style === "cancel") ??
    request.buttons[request.buttons.length - 1];
  const sheet = request.buttons.length >= 3;
  const ordered = sheet
    ? [
        ...request.buttons.filter((button) => button.style !== "cancel"),
        ...request.buttons.filter((button) => button.style === "cancel"),
      ]
    : request.buttons;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => run(cancelButton)}
      statusBarTranslucent
    >
      <Pressable
        style={[styles.backdrop, sheet && styles.backdropSheet]}
        onPress={() => run(cancelButton)}
      >
        <Pressable
          style={[
            sheet ? styles.sheet : styles.card,
            sheet && { paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}
          onPress={() => {}}
        >
          <View style={styles.handle} />
          <Text style={styles.title}>{request.title}</Text>
          {request.message ? (
            <Text style={styles.message}>{request.message}</Text>
          ) : null}
          <View style={sheet ? styles.stack : styles.row}>
            {ordered.map((button) => (
              <Pressable
                key={button.text}
                style={({ pressed }) => [
                  styles.button,
                  !sheet && styles.buttonFlex,
                  button.style === "destructive"
                    ? styles.danger
                    : button.style === "cancel"
                      ? styles.quiet
                      : styles.primary,
                  pressed && { opacity: 0.88 },
                ]}
                onPress={() => run(button)}
              >
                <Text
                  style={[
                    styles.buttonText,
                    button.style === "destructive"
                      ? styles.dangerText
                      : button.style === "cancel"
                        ? styles.quietText
                        : styles.primaryText,
                  ]}
                >
                  {button.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 60, 45, 0.45)",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  backdropSheet: {
    justifyContent: "flex-end",
    paddingHorizontal: 0,
  },
  card: {
    backgroundColor: COLLECTION.surface,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    ...COLLECTION.shadow,
  },
  sheet: {
    backgroundColor: COLLECTION.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 4,
    backgroundColor: COLLECTION.border,
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: COLLECTION.greenDark,
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: COLLECTION.muted,
    textAlign: "center",
  },
  stack: {
    marginTop: 18,
    gap: 10,
  },
  row: {
    marginTop: 18,
    flexDirection: "row",
    gap: 10,
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  buttonFlex: {
    flex: 1,
  },
  primary: {
    backgroundColor: COLLECTION.green,
  },
  quiet: {
    backgroundColor: COLLECTION.greenPale,
  },
  danger: {
    backgroundColor: COLLECTION.danger,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "800",
  },
  primaryText: {
    color: "#FFFFFF",
  },
  quietText: {
    color: COLLECTION.greenDark,
  },
  dangerText: {
    color: "#FFFFFF",
  },
});
