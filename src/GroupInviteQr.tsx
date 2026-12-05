import React, { useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Platform } from "react-native";
import Svg, { Path } from "react-native-svg";
import { captureRef, releaseCapture } from "react-native-view-shot";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import { groupInviteMatrix } from "./groupInvite";
import { useTheme } from "./appearance";

export function GroupInviteQr({ code }: { code: string }) {
  const { palette: p } = useTheme();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const matrix = useMemo(() => groupInviteMatrix(code), [code]);
  const size = Math.sqrt(matrix.length),
    dimension = size + 8;
  const path = useMemo(
    () =>
      Array.from(matrix, (dark, i) =>
        dark ? `M${(i % size) + 4} ${Math.floor(i / size) + 4}h1v1h-1z` : "",
      ).join(""),
    [matrix, size],
  );
  async function share() {
    setBusy(true);
    setError("");
    let file: string | undefined;
    try {
      if (Platform.OS === "web") {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = dimension * 12;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error();
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "black";
        matrix.forEach((dark, i) => {
          if (dark)
            ctx.fillRect(
              (4 + (i % size)) * 12,
              (4 + Math.floor(i / size)) * 12,
              12,
              12,
            );
        });
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = "orbit-group-invite.png";
        link.click();
      } else {
        if (!(await isAvailableAsync())) throw new Error();
        file = await captureRef(ref, { format: "png", result: "tmpfile" });
        await shareAsync(file, {
          mimeType: "image/png",
          UTI: "public.png",
          dialogTitle: "Share group QR",
        });
      }
    } catch {
      setError(
        "Couldn’t share the QR image. You can still copy the invite code.",
      );
    } finally {
      if (file) releaseCapture(file);
      setBusy(false);
    }
  }
  return (
    <View style={{ alignItems: "center", gap: 4 }}>
      <View
        ref={ref}
        collapsable={false}
        accessible
        accessibilityLabel="Group invite QR code"
        style={{ backgroundColor: "white", alignSelf: "center" }}
      >
        <Svg
          width={dimension * 5}
          height={dimension * 5}
          viewBox={`0 0 ${dimension} ${dimension}`}
        >
          <Path d={path} fill="black" />
        </Svg>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={share}
        style={{
          minHeight: 44,
          justifyContent: "center",
          paddingHorizontal: 12,
        }}
      >
        <Text style={{ color: p.accent, fontWeight: "600" }}>
          {Platform.OS === "web" ? "Download QR" : "Share QR image"}
        </Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: p.red }}>
          {error}
        </Text>
      )}
    </View>
  );
}
