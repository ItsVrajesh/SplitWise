import { useTheme , ThemeProvider } from "../appearance";
import { Stack } from "expo-router";

import { AppProvider } from "../../App";

import { LaunchCurtain } from "../LaunchCurtain";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Navigation />
    </ThemeProvider>
  );
}
function Navigation() {
  const { palette } = useTheme();

  return (
    <AppProvider>
      <LaunchCurtain>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "fade_from_bottom",
            contentStyle: { backgroundColor: palette.canvas },
          }}
        />
      </LaunchCurtain>
    </AppProvider>
  );
}
