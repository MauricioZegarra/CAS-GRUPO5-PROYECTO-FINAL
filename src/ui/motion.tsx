// Movement with a meaning: the sun travels to the current hour, a logged dose pops, a finished day is celebrated.
// With "reduce motion" on in the device, everything appears at once in its final place.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useUi } from "./settings.tsx";

/** The browser has no native driver; asking for it there only prints a warning. */
export const NATIVE = Platform.OS !== "web";

/** True when the device asks for less movement. `null` while it is being asked. */
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (mounted) setReduced(v); });
    const change = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => { mounted = false; change.remove(); };
  }, []);
  return reduced;
}

/** Goes from 0 to 1 once; starts again when `key` changes. */
export function useEntrance(key: unknown, duration = 900, delay = 0): Animated.Value {
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) { value.setValue(1); return; }
    value.setValue(0);
    const run = Animated.timing(value, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE });
    run.start();
    return () => run.stop();
  }, [value, reduced, key, duration, delay]);
  return value;
}

/** One slow swing when it appears, for leaves and the hand of Rosa. It never lasts more than 5 seconds (WCAG 2.2.2). */
export function Sway({ children, degrees = 2.5, period = 3200, origin = "50% 100%", style }: {
  children: React.ReactNode; degrees?: number; period?: number; origin?: string; style?: StyleProp<ViewStyle>;
}) {
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced !== false) return;
    const step = (toValue: number) => Animated.timing(value, { toValue, duration: Math.min(period, 4800) / 3, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE });
    const run = Animated.sequence([step(1), step(-1), step(0)]);
    run.start();
    return () => run.stop();
  }, [value, reduced, period]);
  const rotate = value.interpolate({ inputRange: [-1, 1], outputRange: [`${-degrees}deg`, `${degrees}deg`] });
  return <Animated.View style={[style, { transformOrigin: origin, transform: [{ rotate }] }]}>{children}</Animated.View>;
}

/** Jumps into place each time `on` changes. */
export function Pop({ on, children, style }: { on: unknown; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const value = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced !== false) return;
    value.setValue(0.55);
    const run = Animated.spring(value, { toValue: 1, friction: 4, tension: 110, useNativeDriver: NATIVE });
    run.start();
    return () => run.stop();
  }, [value, reduced, on]);
  return <Animated.View style={[style, { transform: [{ scale: value }] }]}>{children}</Animated.View>;
}

const PIECES = 44;

/** Paper pieces that fall once when the last dose of the day is taken. Never catches touches nor is read aloud. */
export function Confetti({ run }: { run: number }) {
  const { colors: c } = useUi();
  const progress = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  const tones = [c.coral, c.sun, c.primary, "#7A70EA", "#3D9BE9"];
  const pieces = useMemo(() => Array.from({ length: PIECES }, (_, i) => ({
    // Spread with the golden ratio: looks random and is the same on every run
    left: ((i * 0.618) % 1) * 100, drift: (((i * 0.382) % 1) - 0.5) * 160, turn: 260 + ((i * 97) % 400), size: 8 + (i % 4) * 3, start: (i % 11) / 40, round: i % 3 === 0,
  })), []);
  useEffect(() => {
    if (run === 0 || reduced !== false) return;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: NATIVE }).start();
  }, [run, reduced, progress]);
  if (run === 0 || reduced !== false) return null;
  return (
    <View style={styles.sky} aria-hidden testID="confetti">
      {pieces.map((p, i) => {
        const range = [p.start, 1];
        return (
          <Animated.View key={i} style={[styles.piece, {
            left: `${p.left}%`, width: p.size, height: p.round ? p.size : p.size * 1.7, borderRadius: p.round ? p.size : 3, backgroundColor: tones[i % tones.length],
            opacity: progress.interpolate({ inputRange: [0, p.start + 0.001, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: progress.interpolate({ inputRange: range, outputRange: [-40, 760], extrapolate: "clamp" }) },
              { translateX: progress.interpolate({ inputRange: range, outputRange: [0, p.drift], extrapolate: "clamp" }) },
              { rotate: progress.interpolate({ inputRange: range, outputRange: ["0deg", `${p.turn}deg`], extrapolate: "clamp" }) },
            ],
          }]} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { position: "absolute", top: 0, left: 0, right: 0, height: 800, zIndex: 20, overflow: "hidden", pointerEvents: "none" },
  piece: { position: "absolute", top: 0 },
});
