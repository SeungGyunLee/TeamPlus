// Adapted from React Native Reusables Button (MIT). See licenses/react-native-reusables.txt.
// Source: packages/registry/src/nativewind/components/ui/button.tsx
// https://github.com/founded-labs/react-native-reusables
import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { motion, radius, space, type, useTheme } from '../../theme/theme';

type PressProps = Omit<React.ComponentProps<typeof Pressable>, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Touch({ style, children, onPressIn, onPressOut, ...props }: PressProps) {
  const scale = useSharedValue(1);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <AnimatedPressable accessibilityRole="button" {...props} style={[style, pressed]}
    onPressIn={event => {
      scale.value = withTiming(0.966, { duration: motion.fast });
      onPressIn?.(event);
    }}
    onPressOut={event => {
      scale.value = withSpring(1, motion.spring);
      onPressOut?.(event);
    }}>
    {children}
  </AnimatedPressable>;
}

type ButtonProps = PressProps & { variant?: 'default' | 'outline' | 'ghost'; size?: 'default' | 'sm' };

export function Button({ children, variant = 'default', size = 'default', disabled, style, ...props }: ButtonProps) {
  const { colors: c } = useTheme();
  const compact = size === 'sm';
  const filled = variant === 'default';
  return <Touch accessibilityState={{ disabled: !!disabled }} disabled={disabled} {...props} style={[{
    minHeight: compact ? 44 : 54, paddingVertical: compact ? space.sm : 14,
    paddingHorizontal: compact ? space.sm : space.lg, borderRadius: radius.field,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
    opacity: disabled ? 0.56 : 1, borderWidth: variant === 'outline' ? 1 : 0, borderColor: c.border,
    backgroundColor: filled ? c.primary : variant === 'outline' ? c.surface : 'transparent',
  }, style]}>
    {typeof children === 'string' ? <Text style={{
      fontFamily: type.strong, fontSize: compact ? 14 : type.label, lineHeight: 22,
      color: filled ? c.onPrimary : c.primary, textAlign: 'center', letterSpacing: -0.4, flexShrink: 1,
    }}>{children}</Text> : children}
  </Touch>;
}
