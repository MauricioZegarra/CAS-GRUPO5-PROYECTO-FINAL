// QR code drawn in the device: no service receives its content. Always dark on white, because some readers fail with inverted codes.
import qrcode from "qrcode-generator";
import React, { useMemo } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

/** White border around the code, in modules, as ISO/IEC 18004 asks. */
const QUIET = 4;

export function qrPath(text: string): { path: string; size: number } {
  // Version 0: the smallest that fits. Level M recovers 15 % of damage.
  const code = qrcode(0, "M");
  // The library writes one byte per character: the text goes in UTF-8 so accents survive.
  code.addData(String.fromCharCode(...new TextEncoder().encode(text)), "Byte");
  code.make();
  const count = code.getModuleCount();
  let path = "";
  for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (code.isDark(y, x)) path += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  return { path, size: count + QUIET * 2 };
}

export function Qr({ text, label, width = 260 }: { text: string; label: string; width?: number }) {
  const { path, size } = useMemo(() => qrPath(text), [text]);
  return (
    <View role="img" aria-label={label} testID="qr" style={{ width, height: width, borderRadius: 16, backgroundColor: "#FFFFFF", overflow: "hidden" }}>
      <Svg width={width} height={width} viewBox={`0 0 ${size} ${size}`} aria-hidden><Path d={path} fill="#12304A" /></Svg>
    </View>
  );
}
