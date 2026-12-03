import { useTheme, themedStyles } from "./appearance";
import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

const size = 216;
// Each strip is one latitude of the same engraved globe.
const ribbons = Array.from({ length: 9 }, (_, index) => {
  const latitude = (index - 4) / 5;
  return {
    y: 108 + latitude * 70,
    radius: 76 * Math.sqrt(1 - latitude * latitude),
    direction: index % 2 === 0 ? 1 : -1,
  };
});

function OrbitFilm({ progress }: { progress: Animated.Value }) {
  const { palette } = useTheme();
  const s = useStyles();

  const track = (times: number[], values: number[]) =>
    progress.interpolate({
      inputRange: times,
      outputRange: values,
      extrapolate: "clamp",
    });
  return (
    <>
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 840"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <RadialGradient id="sky" cx="50%" cy="44%" rx="65%" ry="48%">
            <Stop offset="0" stopColor={palette.heroMiddle} />
            <Stop offset=".58" stopColor={palette.heroStart} />
            <Stop offset="1" stopColor={palette.canvas} />
          </RadialGradient>
        </Defs>
        <Rect width="400" height="840" fill="url(#sky)" />
        {Array.from({ length: 64 }, (_, i) => (
          <Circle
            key={i}
            cx={(i * 157 + 23) % 400}
            cy={(i * i * 31 + i * 61 + 29) % 840}
            r={i % 7 === 0 ? 1.1 : 0.65}
            fill={palette.moon}
            opacity={0.16 + (i % 4) * 0.08}
          />
        ))}
      </Svg>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [
            {
              rotate: progress.interpolate({
                inputRange: [0, 0.56, 1],
                outputRange: ["-34deg", "-16deg", "-12deg"],
              }),
            },
          ],
        }}
      >
        {ribbons.map(({ y, radius, direction }, i) => {
          const delay = Math.abs(4 - i) * 0.025;
          return (
            <Animated.View
              key={i}
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: track([delay, delay + 0.14], [0, 1]),
                  transform: [
                    {
                      translateX: track(
                        [delay, 0.32 + delay, 0.5 + delay],
                        [direction * (105 + i * 8), -direction * 5, 0],
                      ),
                    },
                    {
                      translateY: track(
                        [delay, 0.52 + delay],
                        [(i - 4) * 12, 0],
                      ),
                    },
                  ],
                },
              ]}
            >
              <Svg width={size} height={size}>
                <Ellipse
                  cx="108"
                  cy={y}
                  rx={radius}
                  ry={radius * 0.27}
                  fill="none"
                  stroke={i < 4 ? palette.accent : palette.horizon}
                  strokeWidth={1.1 + i * 0.065}
                />
              </Svg>
            </Animated.View>
          );
        })}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: track([0.36, 0.61], [0, 1]),
              transform: [
                {
                  rotate: progress.interpolate({
                    inputRange: [0.32, 0.77, 1],
                    outputRange: ["-78deg", "-13deg", "-9deg"],
                    extrapolate: "clamp",
                  }),
                },
              ],
            },
          ]}
        >
          <Svg width={size} height={size}>
            <Ellipse
              cx="108"
              cy="108"
              rx="104"
              ry="29"
              stroke={palette.moon}
              fill="none"
              strokeWidth=".9"
            />
            <Circle cx="212" cy="108" r="4" fill={palette.accent} />
          </Svg>
        </Animated.View>
      </Animated.View>
      <View style={s.mask}>
        <Animated.View
          style={{
            opacity: track([0.42, 0.65], [0, 1]),
            transform: [{ translateY: track([0.42, 0.57, 0.69], [52, 6, 0]) }],
          }}
        >
          <Text style={s.title}>Orbit Split</Text>
        </Animated.View>
      </View>
    </>
  );
}

export function LaunchCurtain({ children }: { children: React.ReactNode }) {
  const s = useStyles();

  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(Platform.OS !== "web" && !reduced);
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 3800,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => animation.stop();
  }, [visible, progress]);
  return (
    <View style={s.flex}>
      <View
        style={s.flex}
        accessibilityElementsHidden={visible}
        importantForAccessibility={visible ? "no-hide-descendants" : "auto"}
      >
        {children}
      </View>
      {visible && (
        <Animated.View
          accessible
          accessibilityLabel="Orbit Split"
          accessibilityViewIsModal
          style={[
            s.screen,
            {
              opacity: progress.interpolate({
                inputRange: [0, 0.82, 1],
                outputRange: [1, 1, 0],
              }),
            },
          ]}
        >
          <OrbitFilm progress={progress} />
        </Animated.View>
      )}
    </View>
  );
}
const useStyles = themedStyles((palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: {
      ...StyleSheet.absoluteFill,
      backgroundColor: palette.canvas,
      alignItems: "center",
      justifyContent: "center",
    },
    mask: { overflow: "hidden", paddingHorizontal: 12 },
    title: {
      fontWeight: "700",
      fontSize: 45,
      color: palette.moon,
      letterSpacing: -1.7,
      textAlign: "center",
    },
  }),
);
