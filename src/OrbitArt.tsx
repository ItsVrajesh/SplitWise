import React, { useCallback } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { useTheme } from "./appearance";

const MovingEllipse = Animated.createAnimatedComponent(Ellipse);
const Satellite = Animated.createAnimatedComponent(Circle);

export function LiveOrbitMark() {
  const { palette: p } = useTheme();
  const reduced = useReducedMotion();
  const phase = useSharedValue(0);
  useFocusEffect(
    useCallback(() => {
      if (reduced) return;
      const start = () => {
        phase.set(0);
        phase.set(
          withRepeat(
            withTiming(2 * Math.PI, { duration: 8400, easing: Easing.linear }),
            -1,
          ),
        );
      };
      if (
        AppState.currentState !== "background" &&
        AppState.currentState !== "inactive"
      )
        start();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") start();
        else cancelAnimation(phase);
      });
      return () => {
        subscription.remove();
        cancelAnimation(phase);
      };
    }, [phase, reduced]),
  );
  const outer = useAnimatedProps(() => ({ ry: 8 + 3 * Math.sin(phase.get()) }));
  const inner = useAnimatedProps(() => ({
    ry: 8 + 3.2 * Math.cos(phase.get()),
  }));
  const satellite = useAnimatedProps(() => {
    const angle = phase.get();
    const depth = Math.sin(angle);
    return {
      cx: 20 + 17 * Math.cos(angle),
      cy: 20 + (8 + 3 * depth) * depth,
      r: 1.9 + 0.55 * depth,
    };
  });
  if (reduced) return <OrbitMark />;
  return (
    <Svg width={36} height={36} viewBox="0 0 40 40">
      <G transform="rotate(-34 20 20)">
        <MovingEllipse
          animatedProps={outer}
          cx={20}
          cy={20}
          rx={17}
          fill="none"
          stroke={p.accent}
          strokeWidth={2.1}
        />
        <MovingEllipse
          animatedProps={inner}
          cx={20}
          cy={20}
          rx={12.2}
          fill="none"
          stroke={p.accent}
          strokeWidth={2.8}
        />
        <Satellite
          animatedProps={satellite}
          fill={p.moon}
          stroke={p.canvas}
          strokeWidth={0.7}
        />
      </G>
    </Svg>
  );
}

export function OrbitMark() {
  const { palette: p } = useTheme();
  return (
    <Svg width={36} height={36} viewBox="0 0 40 40">
      <G transform="rotate(-34 20 20)">
        <Ellipse
          cx="20"
          cy="20"
          rx="18"
          ry="10"
          fill="none"
          stroke={p.accent}
          strokeWidth="3.1"
        />
        <Ellipse
          cx="20"
          cy="20"
          rx="12.2"
          ry="11.2"
          fill="none"
          stroke={p.accent}
          strokeWidth="3.1"
        />
      </G>
    </Svg>
  );
}
export function OrbitBackdrop() {
  const { palette: p, name } = useTheme();
  const opacity =
    name === "Obsidian" || name === "Graphite" ? 0.14 : p.light ? 0.22 : 0.58;
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 850"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="wave" x1="0" y1="0" x2="10%" y2="100%">
            <Stop offset="0" stopColor={p.horizon} stopOpacity=".55" />
            <Stop offset="47%" stopColor={p.heroMiddle} stopOpacity=".62" />
            <Stop offset="1" stopColor={p.canvas} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path
          d="M-10 271 C220 320 271 33 414 145 V410 H-10Z"
          fill="url(#wave)"
        />
        <Path
          d="M-8 745 C148 777 219 812 305 730 Q352 683 411 688 V850 H-8Z"
          fill="url(#wave)"
        />
        <Path
          d="M-8 745 C148 777 219 812 305 730 Q352 683 411 688"
          fill="none"
          stroke={p.horizon}
          strokeOpacity=".6"
          strokeWidth=".9"
        />
      </Svg>
    </View>
  );
}
export function GroupEmblem() {
  const { palette: p } = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 112">
      <Defs>
        <LinearGradient id="glass">
          <Stop offset="0" stopColor={p.horizon} stopOpacity=".55" />
          <Stop offset="1" stopColor={p.pale} stopOpacity=".2" />
        </LinearGradient>
        <LinearGradient id="people" x2="1" y2="1">
          <Stop offset="0" stopColor={p.moon} />
          <Stop offset="1" stopColor={p.horizon} />
        </LinearGradient>
      </Defs>
      <Path
        d="M36 44 Q36 38 42 34L102 3 Q106 1 110 4L127 15 Q131 18 131 23V74Q131 78 125 81L63 109Q59 111 55 108L39 99Q36 97 36 92Z"
        fill="url(#glass)"
        stroke={p.ridge}
      />
      <Ellipse
        cx="86"
        cy="75"
        rx="68"
        ry="20"
        transform="rotate(-16 86 75)"
        fill="none"
        stroke={p.horizon}
        strokeWidth=".8"
      />
      <G fill="url(#people)">
        <Circle cx="94" cy="40" r="9" />
        <Rect x="80" y="51" width="28" height="20" rx="9" />
        <Circle cx="72" cy="51" r="9" />
        <Rect x="57" y="62" width="30" height="20" rx="9" />
      </G>
    </Svg>
  );
}
