import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, useColorScheme } from "react-native";

type Signature = {
  canvas: string;
  surface: string;
  surfaceMuted: string;
  line: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  pale: string;
  ridge: string;
  light?: boolean;
};
function finish(s: Signature) {
  return {
    ...s,
    primary: s.accent,
    green: s.light ? "#216441" : "#A5E6AE",
    red: s.light ? "#A13636" : "#FFAC9B",
    heroStart: s.surface,
    heroMiddle: s.pale,
    heroEnd: s.canvas,
    horizon: s.accent,
    moon: s.accent,
    perforation: s.line,
  };
}
export const themes = {
  Obsidian: finish({
    canvas: "#101111",
    surface: "#202225",
    surfaceMuted: "#282B2E",
    line: "#383C3F",
    ink: "#F7F8F5",
    muted: "#B1B3AE",
    accent: "#B9F458",
    onAccent: "#16200B",
    pale: "#303B26",
    ridge: "#47583C",
  }),
  "Deep Ocean": finish({
    canvas: "#081424",
    surface: "#12253E",
    surfaceMuted: "#19314D",
    line: "#354B65",
    ink: "#F1F6FF",
    muted: "#AEBDD1",
    accent: "#7EB4FF",
    onAccent: "#061B36",
    pale: "#203C5E",
    ridge: "#315984",
  }),
  Midnight: finish({
    canvas: "#131022",
    surface: "#231D38",
    surfaceMuted: "#2D2545",
    line: "#473E5C",
    ink: "#F7F3FF",
    muted: "#C4B9D7",
    accent: "#C1A1FF",
    onAccent: "#221235",
    pale: "#382950",
    ridge: "#604681",
  }),
  Graphite: finish({
    canvas: "#151515",
    surface: "#242424",
    surfaceMuted: "#303030",
    line: "#454545",
    ink: "#F5F5F5",
    muted: "#B9B9B9",
    accent: "#D3D3D3",
    onAccent: "#161616",
    pale: "#343434",
    ridge: "#626262",
  }),
  "Solar Flare": finish({
    canvas: "#1A1410",
    surface: "#2B211A",
    surfaceMuted: "#38291D",
    line: "#534033",
    ink: "#FFF5ED",
    muted: "#D1BCAA",
    accent: "#FF9C5F",
    onAccent: "#331B0A",
    pale: "#482D1C",
    ridge: "#74472F",
  }),
  Nordic: finish({
    light: true,
    canvas: "#EDF3F3",
    surface: "#FFFFFF",
    surfaceMuted: "#E1EDED",
    line: "#C2D4D4",
    ink: "#102928",
    muted: "#476361",
    accent: "#086A66",
    onAccent: "#FFFFFF",
    pale: "#D3E8E5",
    ridge: "#B3D3CE",
  }),
  Ivory: finish({
    light: true,
    canvas: "#F8F4E9",
    surface: "#FFFCF5",
    surfaceMuted: "#F1E8D6",
    line: "#DBCFB9",
    ink: "#2C251D",
    muted: "#665A49",
    accent: "#815B25",
    onAccent: "#FFFFFF",
    pale: "#EFDFC1",
    ridge: "#D8C49E",
  }),
  Arctic: finish({
    light: true,
    canvas: "#EFF4FF",
    surface: "#FFFFFF",
    surfaceMuted: "#E5EDFF",
    line: "#CAD6EC",
    ink: "#15243D",
    muted: "#50617B",
    accent: "#275BC7",
    onAccent: "#FFFFFF",
    pale: "#D9E5FF",
    ridge: "#B7CAF1",
  }),
};
export type ThemeName = keyof typeof themes;
export type Palette = ReturnType<typeof finish>;
export const themeNames = Object.keys(themes) as ThemeName[];
type Preferences = { manual: ThemeName; follow: boolean; compact: boolean };
const defaults: Preferences = {
  manual: "Obsidian",
  follow: false,
  compact: false,
};
const key = "orbit.appearance.v1";
function decode(raw: string | null): Preferences {
  if (!raw) return defaults;
  const old: Record<string, ThemeName> = {
    Aurora: "Obsidian",
    Tide: "Deep Ocean",
    Iris: "Midnight",
  };
  if (Object.prototype.hasOwnProperty.call(old, raw))
    return { ...defaults, manual: old[raw] };
  try {
    const data = JSON.parse(raw);
    return {
      manual: themeNames.includes(data?.manual) ? data.manual : "Obsidian",
      follow: data?.follow === true,
      compact: data?.compact === true,
    };
  } catch {
    return defaults;
  }
}
const Context = createContext({
  name: "Obsidian" as ThemeName,
  palette: themes.Obsidian,
  compact: false,
  follow: false,
  select: (_name: ThemeName) => {},
  setFollow: (_v: boolean) => {},
  setCompact: (_v: boolean) => {},
});
export const useTheme = () => useContext(Context);
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme(),
    [prefs, setPrefs] = useState(defaults),
    [ready, setReady] = useState(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (active) setPrefs(decode(raw));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (ready)
      writes.current = writes.current
        .then(() => AsyncStorage.setItem(key, JSON.stringify(prefs)))
        .catch(() => {});
  }, [prefs, ready]);
  const value = useMemo(() => {
    const name = prefs.follow
      ? scheme === "light"
        ? "Nordic"
        : "Obsidian"
      : prefs.manual;
    return {
      name,
      palette: themes[name],
      follow: prefs.follow,
      compact: prefs.compact,
      select: (manual: ThemeName) =>
        setPrefs((p) => ({ ...p, manual, follow: false })),
      setFollow: (follow: boolean) => setPrefs((p) => ({ ...p, follow })),
      setCompact: (compact: boolean) => setPrefs((p) => ({ ...p, compact })),
    };
  }, [prefs, scheme]);
  return (
    <Context.Provider value={value}>
      {ready ? (
        children
      ) : (
        <View style={{ flex: 1, backgroundColor: themes.Obsidian.canvas }} />
      )}
    </Context.Provider>
  );
}
export function themedStyles<T>(build: (p: Palette, compact: boolean) => T) {
  const sheets = new Map(
    themeNames.map((n) => [
      n,
      [build(themes[n], false), build(themes[n], true)],
    ]),
  );
  return function useStyles() {
    const { name, compact } = useTheme();
    return sheets.get(name)![compact ? 1 : 0];
  };
}
