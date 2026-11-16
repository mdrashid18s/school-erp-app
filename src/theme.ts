// Colours from the web app (web/app/theme.css), so the app and the website look the same.
export const C = {
  primary: "#0b68b0",
  primaryDark: "#084d82",
  primaryLight: "#1a85d6",
  primaryXlight: "#e6f2fb",
  ground: "#f6f9fc",
  wash: "#f0f6fb",
  line: "#e2edf6",
  edge: "#c5dbee",
  teal: "#2e7d6b",
  tealBg: "#e5f2ee",
  amber: "#f2a33a",
  red: "#b3261e",
  redBg: "#fbeceb",
  ink: "#1a1f2e",
  muted: "#5b6475",
  sand: "#fff3df",
  sandInk: "#6b3f00",
  white: "#ffffff",
} as const;

export const R = { sm: 8, md: 12, lg: 16, xl: 22 } as const;

/** Card look used on every screen (like the web student portal's cards). */
export const card = {
  backgroundColor: C.white,
  borderRadius: R.xl,
  borderWidth: 1,
  borderColor: C.line,
  padding: 16,
} as const;
