import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextProps, type TextStyle } from "react-native";
import { C } from "../theme";

/** "Hind", the website's font. Each weight is its own font file, so fontWeight is turned into the matching family. */
const FAMILY: Record<string, string> = {
  "300": "Hind_300Light",
  "400": "Hind_400Regular",
  normal: "Hind_400Regular",
  "500": "Hind_500Medium",
  "600": "Hind_600SemiBold",
  "700": "Hind_700Bold",
  "800": "Hind_700Bold",
  "900": "Hind_700Bold",
  bold: "Hind_700Bold",
};

export function hind(style: TextProps["style"]): TextStyle {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const family = flat.fontFamily ?? FAMILY[String(flat.fontWeight ?? "400")] ?? FAMILY["400"];
  // The weight is in the font file; keeping fontWeight too would make Android fake a bolder copy.
  return { color: C.ink, ...flat, fontFamily: family, fontWeight: undefined };
}

/** Text in the website's font. Use this instead of react-native's Text everywhere in the app. */
export function Text({ style, ...rest }: React.ComponentProps<typeof RNText>) {
  // React 19: a ref is an ordinary prop and passes through with ...rest.
  return <RNText {...rest} style={hind(style)} />;
}

/** TextInput in the website's font. */
export function TextInput({ style, ...rest }: React.ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...rest} style={hind(style)} />;
}
