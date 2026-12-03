import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View } from "react-native";

const aurora = {
  accent: "#ADF35D",
  primary: "#A6EF58",
  onAccent: "#101C0E",
  ink: "#F3F7FA",
  muted: "#C1CAD5",
  line: "#32454C",
  canvas: "#071218",
  surface: "#111F28",
  surfaceMuted: "#192C35",
  pale: "#183D31",
  green: "#B1F568",
  red: "#FFAD9D",
  heroStart: "#102A2D",
  heroMiddle: "#154334",
  heroEnd: "#0D2027",
  ridge: "#286443",
  horizon: "#70B957",
  moon: "#D5FFA6",
  perforation: "#416354",
};
export type Palette = typeof aurora;
export const themes = {
  Aurora: aurora,
  Tide: {
    ...aurora,
    accent: "#77E6FA",
    primary: "#75DFEE",
    onAccent: "#062329",
    canvas: "#07141E",
    surface: "#102431",
    surfaceMuted: "#173141",
    pale: "#173F50",
    line: "#31505D",
    heroStart: "#103340",
    heroMiddle: "#135363",
    heroEnd: "#102C39",
    ridge: "#23738B",
    horizon: "#66BFD0",
    moon: "#C1F7FF",
    perforation: "#396171",
  },
  Iris: {
    ...aurora,
    accent: "#CBADFF",
    primary: "#C2A0FA",
    onAccent: "#211435",
    canvas: "#15101E",
    surface: "#231D2D",
    surfaceMuted: "#2E253C",
    pale: "#403052",
    line: "#4C4058",
    heroStart: "#35243F",
    heroMiddle: "#523561",
    heroEnd: "#2A2037",
    ridge: "#73508E",
    horizon: "#B58ED6",
    moon: "#ECD5FF",
    perforation: "#675071",
  },
};
export type ThemeName = keyof typeof themes;
const key = "orbit.appearance.v1";
const Context = createContext({
  name: "Aurora" as ThemeName,
  palette: aurora,
  select: (_name: ThemeName) => {},
});
export const useTheme = () => useContext(Context);
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState<ThemeName>("Aurora"),
    [ready, setReady] = useState(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(key)
      .then((value) => {
        if (
          mounted &&
          value &&
          Object.prototype.hasOwnProperty.call(themes, value)
        )
          setName(value as ThemeName);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);
  const value = useMemo(
    () => ({
      name,
      palette: themes[name],
      select(next: ThemeName) {
        setName(next);
        writes.current = writes.current
          .then(() => AsyncStorage.setItem(key, next))
          .catch(() => {});
      },
    }),
    [name],
  );
  return (
    <Context.Provider value={value}>
      {ready ? (
        children
      ) : (
        <View style={{ flex: 1, backgroundColor: aurora.canvas }} />
      )}
    </Context.Provider>
  );
}
export function themedStyles<T>(build: (colors: Palette) => T) {
  const sheets = {
    Aurora: build(themes.Aurora),
    Tide: build(themes.Tide),
    Iris: build(themes.Iris),
  };
  return function useStyles() {
    return sheets[useTheme().name];
  };
}
