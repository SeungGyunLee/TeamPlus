// Adapted from React Native Reusables Button (MIT). See licenses/react-native-reusables.txt.
// Source: packages/registry/src/nativewind/components/ui/button.tsx
// https://github.com/founded-labs/react-native-reusables
import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/theme';

type ButtonProps = Omit<React.ComponentProps<typeof Pressable>, 'style'> & {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm';
  style?: StyleProp<ViewStyle>;
};
export function Button({ children, variant = 'default', size = 'default', disabled, style, ...props }: ButtonProps) {
  const { colors: c } = useTheme();
  const compact = size === 'sm';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} {...props}
    android_ripple={{ color: variant === 'default' ? '#FFFFFF30' : '#77334420', foreground: true }}
    style={[{
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      minHeight: compact ? 44 : 48, paddingHorizontal: compact ? 12 : 20, paddingVertical: compact ? 8 : 14,
      borderRadius: 12, borderWidth: 1, overflow: 'hidden',
      opacity: disabled ? 0.65 : 1,
      backgroundColor: variant === 'default' ? c.primary : 'transparent',
      borderColor: variant === 'outline' ? c.border : variant === 'ghost' ? 'transparent' : c.primary,
    }, style]}>
    {typeof children === 'string' ? <Text style={{ fontFamily: 'Pretendard-SemiBold', fontSize: 15, color: variant === 'default' ? c.onPrimary : c.primary }}>{children}</Text> : children as React.ReactNode}
  </Pressable>;
}
