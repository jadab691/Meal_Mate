import { forwardRef, type ComponentRef } from "react";
import { cssInterop } from "nativewind";
import {
  Text as NativeText,
  type TextProps as NativeTextProps,
  type TextStyle,
} from "react-native";

export type FontVariant =
  | "fustat"
  | "fustat-light"
  | "fustat-medium"
  | "fustat-semibold"
  | "fustat-bold"
  | "fustat-extrabold"
  | "fredoka";

type Props = NativeTextProps & {
  className?: string;
  font?: FontVariant;
};

const FONT_FAMILIES: Record<FontVariant, string> = {
  fustat: "Fustat_400Regular",
  "fustat-light": "Fustat_300Light",
  "fustat-medium": "Fustat_500Medium",
  "fustat-semibold": "Fustat_600SemiBold",
  "fustat-bold": "Fustat_700Bold",
  "fustat-extrabold": "Fustat_800ExtraBold",
  fredoka: "FredokaOne_400Regular",
};

const BaseText = forwardRef<ComponentRef<typeof NativeText>, Props>(function BaseText(
  { font = "fustat", style, ...props },
  ref,
) {
  const fontStyle: TextStyle = { fontFamily: FONT_FAMILIES[font] };

  return (
    <NativeText
      {...props}
      ref={ref}
      style={[fontStyle, style]}
    />
  );
});

BaseText.displayName = "Text";

const Text = cssInterop(BaseText, { className: "style" });

export default Text;
