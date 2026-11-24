import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SuccessToastContextValue = {
  showSuccessToast: (message: string, durationMs?: number) => void;
};

const SuccessToastContext = createContext<SuccessToastContextValue | null>(
  null,
);

export function useSuccessToast() {
  const ctx = useContext(SuccessToastContext);
  if (!ctx) {
    throw new Error("useSuccessToast must be used within SuccessToastProvider");
  }
  return ctx;
}

export function SuccessToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMessage(null);
    });
  }, [opacity]);

  const showSuccessToast = useCallback(
    (nextMessage: string, durationMs = 2000) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setMessage(nextMessage);
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      hideTimer.current = setTimeout(hide, durationMs);
    },
    [hide, opacity],
  );

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  const value = useMemo(() => ({ showSuccessToast }), [showSuccessToast]);

  return (
    <SuccessToastContext.Provider value={value}>
      {children}
      {message ? (
        <View
          pointerEvents="none"
          style={[styles.host, { top: insets.top + 12 }]}
        >
          <Animated.View style={[styles.toast, { opacity }]}>
            <CheckCircle2 size={20} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.text} numberOfLines={3}>
              {message}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </SuccessToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 9999,
    alignItems: "center",
  },
  toast: {
    maxWidth: 420,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#087653",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: "#064E3B",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
});
