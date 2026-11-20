import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";
import { useLang } from "../i18n";
import { C } from "../theme";
import { Text } from "./Text";

const BRAND = "School ERP";
/** The School ERP logo (cap, school, open book), on a white circle so its dark blue reads on the blue screen. */
export const BRAND_LOGO = require("../../assets/images/brand-logo.png");

/**
 * The opening screen while the app checks a saved login: the logo springs in with a little turn, ripples spread out
 * behind it, "School ERP" rises letter by letter, the tagline fades in, and a light runs along the bar below.
 * Built with React Native's own Animated (native driver), so it stays smooth while the app is busy.
 */
export function Splash() {
  const { t } = useLang();
  const { width } = useWindowDimensions();

  // Made once (useState's initializer), the same values for the whole life of the screen.
  const [{ logo, pulse, rings, letters, tag, bar, drift }] = useState(() => ({
    logo: new Animated.Value(0), // 0 → 1: spring in
    pulse: new Animated.Value(0), // breathing after it lands
    rings: [new Animated.Value(0), new Animated.Value(0)],
    letters: BRAND.split("").map(() => new Animated.Value(0)),
    tag: new Animated.Value(0),
    bar: new Animated.Value(0),
    drift: new Animated.Value(0),
  }));

  useEffect(() => {
    const native = { useNativeDriver: true } as const;
    const loops: Animated.CompositeAnimation[] = [];

    Animated.sequence([
      Animated.spring(logo, { toValue: 1, friction: 5, tension: 70, ...native }),
      Animated.stagger(55, letters.map((v) => Animated.timing(v, { toValue: 1, duration: 380, easing: Easing.out(Easing.back(2)), ...native }))),
      Animated.timing(tag, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), ...native }),
    ]).start();

    loops.push(
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), ...native }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), ...native }),
      ])),
    );
    rings.forEach((r, i) =>
      loops.push(
        Animated.loop(Animated.sequence([
          Animated.delay(i * 900),
          Animated.timing(r, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), ...native }),
          Animated.timing(r, { toValue: 0, duration: 0, ...native }),
        ])),
      ),
    );
    loops.push(Animated.loop(Animated.timing(bar, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), ...native })));
    loops.push(
      Animated.loop(Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), ...native }),
        Animated.timing(drift, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.sin), ...native }),
      ])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [logo, pulse, rings, letters, tag, bar, drift]);

  const barWidth = Math.min(220, width * 0.55);

  return (
    <View style={s.root} accessibilityRole="progressbar" accessibilityLabel={t("School ERP is opening", "स्कूल ईआरपी खुल रहा है")}>
      {/* Soft circles drifting in the background. */}
      <Animated.View style={[s.blob, s.blobA, { transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 24] }) }, { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]} />
      <Animated.View style={[s.blob, s.blobB, { transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) }] }]} />

      <View style={s.center}>
        <View style={s.logoWrap}>
          {rings.map((r, i) => (
            <Animated.View
              key={i}
              style={[s.ring, { opacity: r.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.55, 0] }), transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [1, 2.3] }) }] }]}
            />
          ))}
          <Animated.View
            style={[
              s.logo,
              {
                opacity: logo.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
                transform: [
                  { scale: Animated.multiply(logo.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }), pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] })) },
                  { rotate: logo.interpolate({ inputRange: [0, 1], outputRange: ["-25deg", "0deg"] }) },
                ],
              },
            ]}
          >
            <Image source={BRAND_LOGO} style={{ width: 118, height: 118 }} contentFit="contain" />
          </Animated.View>
        </View>

        <View style={s.word}>
          {BRAND.split("").map((ch, i) => (
            <Animated.Text
              key={i}
              style={[
                s.letter,
                {
                  opacity: letters[i],
                  transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: letters[i].interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
                },
              ]}
            >
              {ch === " " ? " " : ch}
            </Animated.Text>
          ))}
        </View>

        <Animated.View style={{ opacity: tag, transform: [{ translateY: tag.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
          <Text style={s.tag}>{t("Your school, in your pocket", "आपका स्कूल, आपकी जेब में")}</Text>
        </Animated.View>
      </View>

      {/* A light running along the bar. */}
      <View style={[s.track, { width: barWidth }]}>
        <Animated.View style={[s.glow, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-80, barWidth] }) }] }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.primary, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  blob: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)" },
  blobA: { width: 320, height: 320, top: -90, right: -110 },
  blobB: { width: 260, height: 260, bottom: -80, left: -100, backgroundColor: "rgba(242,163,58,0.12)" },
  center: { alignItems: "center" },
  logoWrap: { width: 136, height: 136, alignItems: "center", justifyContent: "center", marginBottom: 26 },
  ring: { position: "absolute", width: 136, height: 136, borderRadius: 68, borderWidth: 2, borderColor: C.amber },
  logo: {
    width: 136, height: 136, borderRadius: 68, backgroundColor: C.white, alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 10,
  },
  word: { flexDirection: "row" },
  letter: { color: C.white, fontSize: 36, fontFamily: "Hind_700Bold", letterSpacing: 0.5 },
  tag: { color: "#d8e9f7", fontSize: 16, marginTop: 6, fontFamily: "Hind_500Medium" },
  track: { position: "absolute", bottom: 90, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  glow: { width: 80, height: 4, borderRadius: 2, backgroundColor: C.amber },
});
