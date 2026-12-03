import { useTheme } from "./appearance";
import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

export function PostcardScenery() {
  const { palette } = useTheme();

  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={StyleSheet.absoluteFill}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="150 0 210 220"
        preserveAspectRatio="xMidYMid slice"
      >
        <Path d="M0 220V200L268 0H360V220Z" fill={palette.heroMiddle} />
        <Path d="M136 220L360 52V220Z" fill={palette.ridge} />
        <Path d="M264 220L360 146V220Z" fill={palette.horizon} />
        <Circle cx="283" cy="63" r="38" fill={palette.moon} />
        <Path d="M0 0H360V220H0Z" fill={palette.canvas} opacity={0.15} />
      </Svg>
    </View>
  );
}
