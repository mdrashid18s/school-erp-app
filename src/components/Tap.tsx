import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";
import { Pressable as RNPressable, type GestureResponderEvent, type PressableProps } from "react-native";
import { trackClick } from "../activity";

/**
 * React Native's Pressable, plus one line in the audit log for every press (see src/activity.ts).
 * The label is the accessibility label, else the text inside the button. Every screen imports Pressable from here
 * instead of "react-native", so no press is missed. (`ref` is an ordinary prop in React 19 and passes straight through.)
 */
export function Pressable(props: ComponentProps<typeof RNPressable>) {
  const { onPress } = props;
  const press = onPress
    ? (e: GestureResponderEvent) => {
        try {
          trackClick(labelOf(props));
        } catch {
          // tracking must never stop a button from working
        }
        onPress(e);
      }
    : undefined;
  return <RNPressable {...props} onPress={press} />;
}

function labelOf(p: PressableProps): string {
  if (typeof p.accessibilityLabel === "string" && p.accessibilityLabel.trim()) return p.accessibilityLabel;
  if (typeof p["aria-label"] === "string" && p["aria-label"].trim()) return p["aria-label"];
  const text = typeof p.children === "function" ? "" : textOf(p.children as ReactNode, 0);
  return text.trim() || p.testID || "(no label)";
}

/** The words inside a button (a few levels deep, at most 120 characters). */
function textOf(node: ReactNode, depth: number): string {
  if (depth > 6 || node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((n) => textOf(n, depth + 1)).filter(Boolean).join(" ").slice(0, 120);
  if (isValidElement<{ children?: ReactNode; accessibilityLabel?: string }>(node)) {
    if (typeof node.props.accessibilityLabel === "string") return node.props.accessibilityLabel;
    return Children.toArray(node.props.children).map((n) => textOf(n, depth + 1)).filter(Boolean).join(" ").slice(0, 120);
  }
  return "";
}
