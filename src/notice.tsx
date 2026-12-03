import { useTheme } from "./appearance";
import React, { useEffect, useState } from "react";
import {
  Alert as NativeAlert,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  type AlertButton,
} from "react-native";

type Message = { title: string; detail?: string; buttons?: AlertButton[] };
let receive: ((message: Message) => void) | undefined;
export const Alert = {
  alert(title: string, detail?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== "web") return NativeAlert.alert(title, detail, buttons);
    receive?.({ title, detail, buttons });
  },
};
export function NoticeHost() {
  const { palette } = useTheme();

  const [message, setMessage] = useState<Message | null>(null);
  useEffect(() => {
    receive = setMessage;
    return () => {
      receive = undefined;
    };
  }, []);
  if (!message) return null;
  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={() => setMessage(null)}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "#18152D80",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: 400,
            padding: 22,
            borderRadius: 20,
            backgroundColor: palette.surface,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ fontSize: 21, color: palette.ink, fontWeight: "700" }}
          >
            {message.title}
          </Text>
          {!!message.detail && (
            <Text
              style={{
                color: palette.muted,
                lineHeight: 22,
                marginVertical: 12,
              }}
            >
              {message.detail}
            </Text>
          )}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            {(message.buttons || [{ text: "OK" }]).map((button, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                onPress={() => {
                  setMessage(null);
                  button.onPress?.();
                }}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Text
                  style={{
                    fontWeight: "700",
                    color:
                      button.style === "destructive"
                        ? palette.red
                        : palette.accent,
                  }}
                >
                  {button.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
