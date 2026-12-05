import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Check, ChevronRight, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themes, themeNames, useTheme, type ThemeName } from "./appearance";

function Swatch({
  name,
  checked = false,
}: {
  name: ThemeName;
  checked?: boolean;
}) {
  const p = themes[name];
  return (
    <View
      style={[s.swatch, { backgroundColor: p.canvas, borderColor: p.ridge }]}
    >
      <View style={[s.stripe, { backgroundColor: p.accent }]} />
      {checked && (
        <View style={[s.check, { backgroundColor: p.accent }]}>
          <Check size={13} strokeWidth={3} color={p.onAccent} />
        </View>
      )}
    </View>
  );
}

export function ThemeStudio() {
  const [open, setOpen] = useState(false);
  const { name, palette: p, follow } = useTheme();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Choose theme, " + name}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          s.entry,
          {
            backgroundColor: p.surface,
            borderColor: p.line,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Swatch name={name} />
        <Text style={[s.flex, s.label, { color: p.ink }]}>Appearance</Text>
        <Text style={{ color: p.muted }}>{follow ? "System" : name}</Text>
        <ChevronRight size={17} color={p.muted} />
      </Pressable>
      <QuickSwitcher visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function QuickSwitcher({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const {
    palette: p,
    name,
    select,
    follow,
    setFollow,
    compact,
    setCompact,
  } = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width, fontScale } = useWindowDimensions();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View style={s.overlay}>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={[
            s.sheet,
            { backgroundColor: p.surface, maxHeight: height - insets.top - 8 },
          ]}
        >
          <View style={s.header}>
            <Text
              accessibilityRole="header"
              style={[s.flex, s.title, { color: p.ink }]}
            >
              Choose theme
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close theme picker"
              onPress={onClose}
              style={s.close}
            >
              <X size={20} color={p.muted} />
            </Pressable>
          </View>
          <ScrollView
            bounces={false}
            contentContainerStyle={{
              paddingBottom: Math.max(12, insets.bottom),
            }}
          >
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Themes"
              style={s.grid}
            >
              {themeNames.map((option) => {
                const active = name === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityLabel={option}
                    accessibilityState={{ checked: active }}
                    aria-checked={active}
                    onPress={() => {
                      select(option);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      s.option,
                      {
                        width: width < 320 || fontScale > 1.4 ? "100%" : "49%",
                        borderColor: active ? p.accent : p.line,
                        backgroundColor: active ? p.pale : p.canvas,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Swatch name={option} checked={active} />
                    <Text style={[s.flex, s.label, { color: p.ink }]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[s.preferences, { borderColor: p.line }]}>
              {[
                { label: "Follow system", value: follow, change: setFollow },
                { label: "Compact layout", value: compact, change: setCompact },
              ].map(({ label, value, change }) => (
                <View key={label} style={s.pref}>
                  <Text style={[s.flex, { color: p.ink }]}>{label}</Text>
                  <Switch
                    accessibilityLabel={label}
                    value={value}
                    onValueChange={change}
                    thumbColor={value ? p.onAccent : p.muted}
                    trackColor={{ false: p.line, true: p.accent }}
                  />
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1 },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    marginTop: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  swatch: {
    width: 24,
    height: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stripe: {
    position: "absolute",
    width: 32,
    height: 14,
    bottom: -3,
    transform: [{ rotate: "-32deg" }],
  },
  check: {
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,.48)",
  },
  sheet: {
    width: "100%",
    maxWidth: 480,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    flexShrink: 1,
  },
  header: { minHeight: 52, flexDirection: "row", alignItems: "center" },
  title: { fontSize: 19, fontWeight: "600" },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 6,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 11,
  },
  label: { fontSize: 14, fontWeight: "600" },
  preferences: { marginTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  pref: { minHeight: 44, flexDirection: "row", alignItems: "center" },
});
