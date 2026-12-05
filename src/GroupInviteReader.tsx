import React, { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { ScanLine, ImagePlus } from "lucide-react-native";
import { useTheme } from "./appearance";
import { readGroupInvite } from "./groupInvite";
import { imageCodes } from "./qrImage";

export function GroupInviteReader({
  onCode,
}: {
  onCode: (value: string) => void;
}) {
  const { palette: p } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const operation = useRef(0),
    scanning = useRef(false),
    locked = useRef(false);
  useFocusEffect(
    useCallback(
      () => () => {
        operation.current++;
        scanning.current = false;
        locked.current = false;
        setCamera(false);
        setBusy(false);
      },
      [],
    ),
  );
  function accept(values: string[]) {
    const codes = [
      ...new Set(values.map(readGroupInvite).filter((v): v is string => !!v)),
    ];
    if (codes.length === 1) {
      onCode(codes[0]);
      setMessage("Invite code filled in. Tap Join group to confirm.");
    } else
      setMessage(
        codes.length > 1
          ? "Choose an image with just one group invite."
          : "No Orbit Split group invite found. Try another QR or enter the code below.",
      );
  }
  async function start(source: "camera" | "photo") {
    if (locked.current) return;
    locked.current = true;
    scanning.current = false;
    setCamera(false);
    setMessage("");
    setBusy(true);
    const id = ++operation.current;
    try {
      if (source === "camera") {
        if (Platform.OS === "web" && !("BarcodeDetector" in globalThis)) {
          setMessage(
            "This browser supports image uploads. Use Upload QR or scan in the mobile app.",
          );
          return;
        }
        const allowed = permission?.granted
          ? permission
          : await requestPermission();
        if (id !== operation.current) return;
        if (!allowed.granted) {
          setMessage("Allow camera access to scan, or upload a QR image.");
          return;
        }
        scanning.current = true;
        setCamera(true);
      } else {
        const result = await launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 1,
        });
        if (id !== operation.current || result.canceled) return;
        const codes = await imageCodes(result.assets[0].uri);
        if (id === operation.current) accept(codes);
      }
    } catch {
      if (id === operation.current)
        setMessage(
          source === "camera"
            ? "Camera unavailable. Try Upload QR instead."
            : "Couldn’t read that image. Try a clear QR screenshot.",
        );
    } finally {
      if (id === operation.current) {
        locked.current = false;
        setBusy(false);
      }
    }
  }
  return (
    <View style={{ gap: 10, marginBottom: 18 }}>
      <Text style={{ color: p.muted, lineHeight: 20 }}>
        Scan a friend’s group QR, choose a saved image, or enter the invite
        code.
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["camera", "photo"] as const).map((source) => (
          <Pressable
            key={source}
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void start(source)}
            style={[
              s.action,
              {
                backgroundColor: p.surface,
                borderColor: p.line,
                opacity: busy ? 0.65 : 1,
              },
            ]}
          >
            {source === "camera" ? (
              <ScanLine size={19} color={p.accent} />
            ) : (
              <ImagePlus size={19} color={p.accent} />
            )}
            <Text style={{ color: p.ink, fontWeight: "600" }}>
              {source === "camera" ? "Scan QR" : "Upload QR"}
            </Text>
          </Pressable>
        ))}
      </View>
      {camera && (
        <View style={{ gap: 6 }}>
          <View style={s.camera}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onMountError={() => {
                scanning.current = false;
                setCamera(false);
                setMessage("Camera unavailable. Try Upload QR instead.");
              }}
              onBarcodeScanned={({ data }) => {
                if (!scanning.current) return;
                scanning.current = false;
                setCamera(false);
                accept([data]);
              }}
            />
            <View
              pointerEvents="none"
              style={[s.finder, { borderColor: p.accent }]}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              scanning.current = false;
              setCamera(false);
            }}
            style={s.cancel}
          >
            <Text style={{ color: p.accent }}>Close scanner</Text>
          </Pressable>
        </View>
      )}
      {!!message && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: p.ink, lineHeight: 20 }}
        >
          {message}
        </Text>
      )}
      {!!message &&
        permission?.canAskAgain === false &&
        !permission.granted &&
        Platform.OS !== "web" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void Linking.openSettings()}
            style={s.cancel}
          >
            <Text style={{ color: p.accent }}>Camera settings</Text>
          </Pressable>
        )}
    </View>
  );
}
const s = StyleSheet.create({
  action: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  camera: {
    height: 235,
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111",
  },
  finder: { width: 165, height: 165, borderWidth: 2, borderRadius: 12 },
  cancel: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "center",
    paddingHorizontal: 12,
  },
});
