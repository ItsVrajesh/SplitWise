import { Stack } from "expo-router";
import { palette } from "../theme";
import { AppProvider } from "../../App";

export default function RootLayout() {
  return (
    <AppProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade_from_bottom",
          contentStyle: { backgroundColor: palette.canvas },
        }}
      />
    </AppProvider>
  );
}
