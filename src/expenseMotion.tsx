import { useTheme, themedStyles } from "./appearance";
import React, { useEffect } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import Animated, {
  FadeInDown,
  FadeOut,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const radius = 29;
const circumference = 2 * Math.PI * radius;

export function PaymentRing({ fraction }: { fraction: number }) {
  const { palette } = useTheme();

  const progress = useSharedValue(fraction);
  useEffect(() => {
    progress.set(
      withTiming(fraction, {
        duration: 310,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [fraction, progress]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.get()),
  }));
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={72} height={72} viewBox="0 0 72 72">
        <Circle
          cx={36}
          cy={36}
          r={radius}
          fill="none"
          stroke={palette.line}
          strokeWidth={6}
        />
        <AnimatedCircle
          cx={36}
          cy={36}
          r={radius}
          fill="none"
          stroke={palette.accent}
          strokeWidth={6}
          strokeDasharray={[circumference, circumference]}
          rotation={-90}
          originX={36}
          originY={36}
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
}

export function ShareMeter({ fraction }: { fraction: number }) {
  const styles = useStyles();

  const progress = useSharedValue(fraction);
  useEffect(() => {
    progress.set(
      withTiming(fraction, {
        duration: 230,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [fraction, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  return (
    <View
      style={styles.track}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

export function MotionReveal({
  delay = 0,
  children,
  style,
}: ViewProps & { delay?: number }) {
  const styles = useStyles();

  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? undefined : FadeInDown.delay(delay).duration(240)}
      exiting={reduced ? undefined : FadeOut.duration(120)}
      style={[styles.reveal, style]}
    >
      {children}
    </Animated.View>
  );
}

const useStyles = themedStyles((palette) =>
  StyleSheet.create({
    reveal: { minWidth: 0 },
    track: {
      height: 4,
      backgroundColor: palette.line,
      borderRadius: 4,
      overflow: "hidden",
    },
    fill: { height: "100%", backgroundColor: palette.accent, borderRadius: 4 },
  }),
);
