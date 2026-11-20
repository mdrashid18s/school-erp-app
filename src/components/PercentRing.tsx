import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { band } from "../scoreBand";
import { C } from "../theme";
import { Text } from "./Text";

/**
 * A percentage in a circle: a light track with an arc filled to the percentage, in the score's colour (the same
 * colours as everywhere else), and the number in the middle. `null` shows an empty ring with a dash.
 */
export function PercentRing({ percent, size = 54, stroke = 5 }: { percent: number | null; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const p = percent === null ? 0 : Math.max(0, Math.min(100, percent));
  const color = percent === null ? C.muted : band(percent);
  const label = percent === null ? "–" : `${Math.round(percent)}%`;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityLabel={label}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth={stroke} fill="none" />
        {p > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
            strokeDasharray={`${length} ${length}`} strokeDashoffset={length * (1 - p / 100)} />
        )}
      </Svg>
      <Text style={{ fontSize: size * 0.26, fontWeight: "800", color }} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </View>
  );
}
