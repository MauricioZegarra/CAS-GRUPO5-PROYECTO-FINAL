import React from "react";
import { View } from "react-native";

/** MediFácil mark: a two-colour capsule on a teal tile. Drawn with views, so it is sharp at any size. */
export function Logo({ size }: { size: number }) {
  const half = { width: size * 0.31, height: size * 0.28 };
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.26, backgroundColor: "#1F7C78", alignItems: "center", justifyContent: "center" }}>
      <View style={{ flexDirection: "row", borderRadius: size * 0.14, overflow: "hidden", transform: [{ rotate: "-45deg" }] }}>
        <View style={[half, { backgroundColor: "#FFFFFF" }]} />
        <View style={[half, { backgroundColor: "#E8913F" }]} />
      </View>
    </View>
  );
}
