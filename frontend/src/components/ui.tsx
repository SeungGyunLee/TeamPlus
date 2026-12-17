import React, { createContext, useContext, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TextInputProps, useWindowDimensions, View, ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, ReduceMotion, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { router, useSegments } from 'expo-router';
import { ArrowLeft, ArrowUpRight, ChevronRight, Inbox } from 'lucide-react-native';
import { motion, radius, shadow, space, type, useTheme } from '../theme/theme';
import { Touch } from './ui/button';
export { Button, Touch } from './ui/button';

export function T({ children, size = type.body, muted, bold, color, style, ...props }: React.ComponentProps<typeof Text> & {
  size?: number; muted?: boolean; bold?: boolean; color?: string;
}) {
  const { colors: c } = useTheme();
  return <Text {...props} style={[{
    fontFamily: bold ? type.strong : type.regular, fontSize: size,
    lineHeight: Math.ceil(size * (size >= 20 ? 1.3 : 1.46)), letterSpacing: size * (bold ? -0.035 : -0.018),
    color: color ?? (muted ? c.muted : c.foreground), includeFontPadding: false,
  }, style]}>{children}</Text>;
}

export function Row({ style, ...props }: ViewProps) {
  return <View {...props} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md }, style]}/>;
}

export function Card({ style, ...props }: ViewProps) {
  const { colors: c } = useTheme();
  const fill = StyleSheet.flatten(style)?.backgroundColor;
  const color = typeof fill === 'string' ? fill : c.surface;
  const surface = useAnimatedStyle(() => ({ backgroundColor: withTiming(color, { duration: motion.normal }) }), [color]);
  return <Animated.View {...props} style={[{
    ...shadow, shadowColor: c.shadow, borderRadius: radius.card, padding: space.page, gap: space.lg,
  }, surface, style]}/>;
}

const ScrollOffset = createContext<SharedValue<number> | null>(null);
export function Parallax({ children }: React.PropsWithChildren) {
  const offset = useContext(ScrollOffset);
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    // Anchor the upper edge so scrolling never uncovers the card behind the artwork.
    transform: [{ scale: reduced ? 1 : 1 + Math.min(0.14, Math.max(0, offset?.value ?? 0) * 0.0008) }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, transformOrigin: 'center top' }, style]}>{children}</Animated.View>;
}

export function Entry({ index = 0, ...props }: ViewProps & { index?: number }) {
  return <Animated.View entering={FadeInDown.duration(motion.normal).delay(Math.min(index, 5) * motion.stagger)
    .reduceMotion(ReduceMotion.System)} {...props}/>;
}

export function Screen({ children, title, back = false, action, header }: React.PropsWithChildren<{
  title: string; back?: boolean; action?: React.ReactNode; header?: React.ReactNode;
}>) {
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const inTabs = useSegments()[0] === '(tabs)';
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => { offset.value = event.contentOffset.y; });
  const canvas = useAnimatedStyle(() => ({ backgroundColor: withTiming(c.background, { duration: motion.normal }) }), [c.background]);
  return <Animated.View style={[{ flex: 1 }, canvas]}>
    <SafeAreaView edges={inTabs ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollOffset.Provider value={offset}>
          <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingHorizontal: width < 365 ? space.lg : space.page, paddingTop: space.lg,
              paddingBottom: 32, gap: space.page, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
            {header ?? <Row style={{ minHeight: 44 }}>
              {back && <Touch accessibilityLabel="뒤로 가기" onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
                style={{ width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}>
                <ArrowLeft size={21} color={c.foreground}/>
              </Touch>}
              <T accessibilityRole="header" size={back ? 22 : type.title} bold style={{ flex: 1 }}>{title}</T>{action}
            </Row>}
            {children}
          </Animated.ScrollView>
        </ScrollOffset.Provider>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Animated.View>;
}

export function Field({ onFocus, onBlur, style, ...props }: TextInputProps) {
  const { colors: c } = useTheme();
  const [focus, setFocus] = useState(false);
  return <TextInput placeholderTextColor={c.secondary} selectionColor={c.primary} maxLength={40} {...props}
    onFocus={e => { setFocus(true); onFocus?.(e); }} onBlur={e => { setFocus(false); onBlur?.(e); }}
    style={[{ minHeight: 52, backgroundColor: c.background, color: c.foreground, borderWidth: 1,
      borderColor: focus ? c.primary : c.border, borderRadius: radius.field, paddingHorizontal: 14,
      paddingVertical: 12, fontFamily: type.regular, fontSize: type.label, letterSpacing: -0.3 }, style]}/>;
}

export function Chip({ label, selected, onPress, accessibilityLabel }: {
  label: string; selected?: boolean; onPress?: () => void; accessibilityLabel?: string;
}) {
  const { colors: c } = useTheme();
  return <Touch accessibilityLabel={accessibilityLabel ?? label} accessibilityRole={onPress ? 'button' : 'text'}
    accessibilityState={{ selected }} onPress={onPress} style={{ minHeight: 44, paddingHorizontal: 15,
      justifyContent: 'center', alignItems: 'center', borderRadius: radius.pill,
      backgroundColor: selected ? c.primary : c.surface, borderWidth: 1, borderColor: selected ? c.primary : c.border }}>
    <T size={14} bold={selected} color={selected ? c.onPrimary : c.foreground}>{label}</T>
  </Touch>;
}

export function Segments({ labels, index, onChange }: {
  labels: string[]; index: number; onChange: (index: number) => void;
}) {
  const { colors: c } = useTheme();
  const [width, setWidth] = useState(0);
  const item = Math.max(0, width - 8) / labels.length;
  const slider = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(item * index, motion.spring) }] }), [item, index]);
  return <Row onLayout={e => setWidth(e.nativeEvent.layout.width)}
    style={{ padding: 4, gap: 0, backgroundColor: c.elevated, borderRadius: radius.field }}>
    <Animated.View style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: item, backgroundColor: c.surface,
      borderRadius: radius.sm, ...shadow, shadowColor: c.shadow }, slider]}/>
    {labels.map((label, i) => <Touch key={label} accessibilityRole="tab" accessibilityState={{ selected: i === index }}
      onPress={() => onChange(i)} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
      <T bold={index === i} size={14} color={index === i ? c.primary : c.muted}>{label}</T>
    </Touch>)}
  </Row>;
}

export function Section({ title, extra }: { title: string; extra?: string }) {
  return <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
    <T accessibilityRole="header" size={type.section} bold>{title}</T>{!!extra && <T size={13} muted>{extra}</T>}
  </Row>;
}
export function Badge({ children, tone = 'primary' }: React.PropsWithChildren<{ tone?: 'primary' | 'success' | 'warning' | 'muted' }>) {
  const { colors: c } = useTheme();
  const [bg, ink] = { primary: [c.soft, c.primary], success: [c.successBg, c.success],
    warning: [c.warningBg, c.warning], muted: [c.elevated, c.muted] }[tone];
  return <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill,
    alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: bg }}>
    <T size={12} bold color={ink}>{children}</T>
  </View>;
}
export function LinkRow({ title, description, onPress, arrow = false }: {
  title: string; description: string; onPress: () => void; arrow?: boolean;
}) {
  const { colors: c } = useTheme();
  const Icon = arrow ? ArrowUpRight : ChevronRight;
  return <Touch onPress={onPress}><Row style={{ padding: space.lg, borderRadius: radius.field, backgroundColor: c.surface }}>
    <View style={{ flex: 1, gap: 4 }}><T size={17} bold>{title}</T><T size={13} muted>{description}</T></View>
    <Icon color={c.primary} size={20}/>
  </Row></Touch>;
}
export function Empty({ title, description }: { title: string; description: string }) {
  const { colors: c } = useTheme();
  return <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 32 }}><Inbox color={c.primary} size={28}/>
    <T size={18} bold style={{ textAlign: 'center' }}>{title}</T><T muted style={{ textAlign: 'center' }}>{description}</T>
  </Card>;
}

export function Loading() {
  const { colors: c } = useTheme();
  const opacity = useSharedValue(0.62);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(1, { duration: 680 }), -1, true);
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel="불러오는 중"
    style={[{ gap: 10, paddingVertical: 8 }, style]}>
    {[0.48, 0.94, 0.72].map(width => <View key={width} style={{ width: `${width * 100}%`, height: 14, borderRadius: 8, backgroundColor: c.border }}/>)}
  </Animated.View>;
}
