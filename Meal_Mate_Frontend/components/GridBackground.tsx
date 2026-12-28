import { useRef } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";

type Props = {
  size?: number;
  color?: string;
  opacity?: number;
  rotation?: number;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: "none" | "auto";
  backgroundColor?: string;
};

export default function GridBackground({
  size = 50,
  color = "#D4D4D8",
  opacity = 0.4,
  rotation = -15,
  style,
  pointerEvents = "none",
  backgroundColor = "transparent",
}: Props) {
  const idRef = useRef(`grid-${Math.random().toString(36).slice(2, 9)}`);

  return (
    <View className="absolute inset-0 z-0" pointerEvents="none">
      <View
        style={[StyleSheet.absoluteFill, style]}
        pointerEvents={pointerEvents}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern
              id={idRef.current}
              width={size}
              height={size}
              patternUnits="userSpaceOnUse"
              patternTransform={`rotate(${rotation})`}
            >
              <Path
                d={`M ${size} 0 L 0 0 0 ${size}`}
                fill="none"
                stroke={color}
                strokeWidth={0.8}
              />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={backgroundColor} />
          <Rect
            width="100%"
            height="100%"
            fill={`url(#${idRef.current})`}
            opacity={opacity}
          />
        </Svg>
      </View>
    </View>
  );
}
