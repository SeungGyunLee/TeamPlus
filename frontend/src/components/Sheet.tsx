import React, { useMemo } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { motion, radius, useTheme } from '../theme/theme';
import { Row, T, Touch } from './ui';

export function Sheet({ title, children, close }: React.PropsWithChildren<{ title: string; close: () => void }>) {
  const { colors: c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const dy = useSharedValue(0);
  const offset = useAnimatedStyle(() => ({ transform: [{ translateY: dy.value }] }));
  const drag = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 5,
    onPanResponderMove: (_, gesture) => { dy.value = Math.max(0, gesture.dy); },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy > 86 || gesture.vy > 1) close();
      else dy.value = withSpring(0, motion.spring);
    },
    onPanResponderTerminate: () => { dy.value = withSpring(0, motion.spring); },
  }), [close, dy]);
  return <Modal transparent visible statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
    <Animated.View entering={FadeIn.duration(motion.fast)} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.overlay }}>
      <Pressable accessibilityLabel="닫기" onPress={close} style={{ position: 'absolute', inset: 0 }}/>
      <Animated.View entering={FadeInDown.duration(motion.normal)}
        style={{ width: '100%', maxWidth: 620, maxHeight: '85%', alignSelf: 'center', justifyContent: 'flex-end' }}>
        <Animated.View style={[{ backgroundColor: c.surface, borderTopLeftRadius: radius.hero, borderTopRightRadius: radius.hero,
          flexShrink: 1, paddingBottom: bottom + 16 }, offset]}>
          <View {...drag.panHandlers} style={{ paddingHorizontal: 24, paddingTop: 10, gap: 8 }}>
            <View style={{ width: 40, height: 5, borderRadius: 8, alignSelf: 'center', backgroundColor: c.border }}/>
            <Row><T size={22} bold style={{ flex: 1 }}>{title}</T>
              <Touch onPress={close} accessibilityLabel="닫기" style={{ padding: 10 }}><X color={c.muted} size={22}/></Touch>
            </Row>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 12, gap: 16 }}>{children}</ScrollView>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  </Modal>;
}
