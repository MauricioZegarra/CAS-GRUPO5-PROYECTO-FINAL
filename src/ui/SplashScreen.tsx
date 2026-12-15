import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Logo } from "./Logo.tsx";
import { useSettings } from "./settings.tsx";

/** Short enough to keep the first screen inside the 2 s of RNF-03. */
export const SPLASH_MS = 1200;
const native = Platform.OS !== "web";

/** Loading screen with the brand, shown each time the app opens. A tap skips it (RF-11). */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { t, colors } = useSettings();
  const enter = useRef(new Animated.Value(0)).current;
  const load = useRef(new Animated.Value(0)).current;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }).start();
    Animated.timing(load, { toValue: 1, duration: SPLASH_MS - 150, easing: Easing.inOut(Easing.quad), useNativeDriver: native }).start();
    const timer = setTimeout(() => done.current(), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [enter, load]);

  return (
    <Pressable testID="splash" accessibilityLabel={`MediFácil. ${t.loading}`} onPress={onDone}
      style={[styles.root, { backgroundColor: colors.header }]}>
      <Animated.View style={{ opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
        <Logo size={112} />
      </Animated.View>
      <Text style={[styles.brand, { color: colors.onHeader }]}>MediFácil</Text>
      <Text style={[styles.tagline, { color: colors.onHeaderMuted }]}>{t.tagline}</Text>
      <View style={[styles.track, { backgroundColor: colors.headerControl }]}>
        <Animated.View style={[styles.fill, { backgroundColor: colors.onHeaderAccent,
          transform: [{ translateX: load.interpolate({ inputRange: [0, 1], outputRange: [-BAR, 0] }) }] }]} />
      </View>
      <Text style={[styles.loading, { color: colors.onHeaderMuted }]}>{t.loading}</Text>
    </Pressable>
  );
}

const BAR = 180;
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  brand: { fontSize: 38, fontWeight: "800", marginTop: 20 },
  tagline: { fontSize: 17, marginTop: 4 },
  track: { width: BAR, height: 6, borderRadius: 999, overflow: "hidden", marginTop: 40 },
  fill: { width: BAR, height: 6, borderRadius: 999 },
  loading: { fontSize: 14, marginTop: 12 },
});
