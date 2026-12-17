import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { vars } from 'nativewind';
import Animated, { useAnimatedStyle, withTiming, ReduceMotion } from 'react-native-reanimated';
import { useApp } from '../state/AppProvider';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, page: 20 };
export const radius = { sm: 12, field: 16, card: 22, hero: 28, pill: 100 };
export const type = {
  regular: 'Pretendard', strong: 'Pretendard-SemiBold',
  caption: 12, body: 15, label: 16, section: 20, title: 26, display: 32,
};
export const motion = {
  fast: 120, normal: 220, stagger: 55,
  spring: { damping: 19, stiffness: 240, mass: 0.85, reduceMotion: ReduceMotion.System },
};
export const shadow = {
  shadowOffset: { width: 0, height: 3 }, shadowRadius: 12, shadowOpacity: 0.055, elevation: 2,
};
export const light = {
  background: '#F8F7F4', surface: '#FFFFFF', elevated: '#EFEEEB', primary: '#791C39',
  onPrimary: '#FFFFFF', foreground: '#191919', secondary: '#858585', muted: '#696566',
  border: '#E6E3DF', soft: '#F6E7EB', success: '#21654F', successBg: '#E1F0E9',
  warning: '#88511E', warningBg: '#FCEDD9', occupied: '#EFEEEB', shadow: '#321323',
  partial: '#E9BCC8', partialText: '#651632', hero: '#711A35', heroInk: '#FFF7F1', tint: '#F2C7CC',
  sage: '#E1EDE5', pine: '#295747', overlay: '#22131B66',
};
export type Tokens = typeof light;
export const dark: Tokens = {
  background: '#161517', surface: '#232225', elevated: '#302E32', primary: '#F3ABBE',
  onPrimary: '#431427', foreground: '#FCF8F5', secondary: '#AAA5A7', muted: '#C2BCBD',
  border: '#403B40', soft: '#472733', success: '#9CDAC0', successBg: '#1C3B32',
  warning: '#F1C993', warningBg: '#433426', occupied: '#363437', shadow: '#020102',
  partial: '#79394F', partialText: '#FFF4F5', hero: '#61172F', heroInk: '#FFF7F1', tint: '#F2C7CC',
  sage: '#243E36', pine: '#ACDEC9', overlay: '#00000099',
};
const ThemeContext = createContext({ colors: light, isDark: false });
export function ThemeProvider({ children }: React.PropsWithChildren) {
  const system = useColorScheme();
  const { data } = useApp();
  const mode = data?.theme ?? 'light';
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const colors = isDark ? dark : light;
  const animatedCanvas = useAnimatedStyle(() => ({ backgroundColor: withTiming(colors.background, { duration: motion.normal, reduceMotion: ReduceMotion.System }) }), [colors.background]);
  const variables = vars({ '--primary': isDark ? '243 171 190' : '121 28 57', '--canvas': isDark ? '22 21 23' : '248 247 244', '--ink': isDark ? '252 248 245' : '25 25 25' });
  return <ThemeContext.Provider value={{ colors, isDark }}><Animated.View style={[{ flex: 1 }, variables, animatedCanvas]}>{children}</Animated.View></ThemeContext.Provider>;
}
export function useTheme() { return useContext(ThemeContext); }
