import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import { Bell, Volume2, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./appearance";
import type { Snapshot } from "./data";
import { formatMoney } from "./money";
import {
  disablePhoneAlerts,
  enablePhoneAlerts,
  phoneAlertsAvailable,
  registeredDevice,
} from "./splitPush";

const sound = require("../assets/orbit_ripple.wav");
function useChime() {
  const player = useAudioPlayer(sound);
  return useCallback(async () => {
    try {
      await player.seekTo(0);
      player.play();
    } catch {
      /* Device audio may be unavailable. */
    }
  }, [player]);
}

export function SplitAlertSettings() {
  const { palette: p } = useTheme();
  const play = useChime();
  const [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    registeredDevice()
      .then((v) => {
        if (live) setEnabled(!!v);
      })
      .catch(() => {})
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, []);
  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (enabled) await disablePhoneAlerts();
      else await enablePhoneAlerts();
      setEnabled(!enabled);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update phone alerts.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View
      style={[s.panel, { backgroundColor: p.surface, borderColor: p.line }]}
    >
      <Text style={[s.title, { color: p.ink }]}>Split notifications</Text>
      {phoneAlertsAvailable && (
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Phone notifications"
          accessibilityState={{ checked: enabled, disabled: busy }}
          disabled={busy}
          onPress={toggle}
          style={s.row}
        >
          <Bell size={18} color={p.accent} />
          <Text style={[s.flex, { color: p.ink }]}>Phone notifications</Text>
          <Text style={{ color: p.muted }}>
            {busy ? "…" : enabled ? "On" : "Off"}
          </Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={play} style={s.row}>
        <Volume2 size={18} color={p.accent} />
        <Text style={{ color: p.ink }}>Preview Orbit Ripple</Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: p.red }}>
          {error}
        </Text>
      )}
    </View>
  );
}

type Banner = { message: string; groupId: string };
export function SplitAlertBanner({
  data,
  userId,
  open,
}: {
  data: Snapshot;
  userId: string;
  open: (id: string) => void;
}) {
  const { palette: p } = useTheme();
  const insets = useSafeAreaInsets();
  const play = useChime();
  const previous = useRef<Snapshot | null>(null),
    [banner, setBanner] = useState<Banner | null>(null);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        previous.current = null;
        setBanner(null);
      }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const last = previous.current;
    previous.current = data;
    if (
      !last ||
      last === data ||
      (Platform.OS !== "web" && AppState.currentState !== "active")
    )
      return;
    const known = new Set(last.expenses.map((e) => e.id)),
      groups = new Set(last.groups.map((g) => g.id));
    const rows = data.expenses.filter(
      (e) =>
        !known.has(e.id) &&
        groups.has(e.groupId) &&
        e.createdBy !== userId &&
        e.shares.some((s) => s.userId === userId && s.cents > 0),
    );
    const e = rows[0];
    if (!e) return;
    const group = data.groups.find((g) => g.id === e.groupId);
    if (!group) return;
    const share = e.shares.find((s) => s.userId === userId)!;
    const message =
      rows.length === 1
        ? `${group.name} · ${e.title} · Your share ${formatMoney(share.cents, group.currency)}`
        : `${rows.length} new expenses include you.`;
    setBanner({ message, groupId: e.groupId });
    void play();
  }, [data, userId, play]);
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 8500);
    return () => clearTimeout(timer);
  }, [banner]);
  if (!banner) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        s.banner,
        {
          top: insets.top + 8,
          backgroundColor: p.surface,
          borderColor: p.accent,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setBanner(null);
          open(banner.groupId);
        }}
        style={s.flex}
      >
        <Text style={[s.title, { color: p.ink }]}>New split</Text>
        <Text style={{ color: p.muted }}>{banner.message}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss split notification"
        onPress={() => setBanner(null)}
        style={s.close}
      >
        <X size={18} color={p.muted} />
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  panel: { padding: 14, marginTop: 12, borderWidth: 1, borderRadius: 14 },
  row: { minHeight: 44, alignItems: "center", flexDirection: "row", gap: 9 },
  flex: { flex: 1 },
  title: { fontSize: 16, fontWeight: "600" },
  banner: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 20,
    padding: 12,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
