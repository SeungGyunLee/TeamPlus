import { useState } from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { House, MapPin, CalendarDays, Settings2 } from 'lucide-react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/data/api';
import { motion, useTheme } from '../../src/theme/theme';
import { T, Touch } from '../../src/components/ui';

const items = [
  { name: 'index', label: '홈', Icon: House },
  { name: 'places', label: '장소', Icon: MapPin },
  ...api ? [] : [{ name: 'reservations', label: '내 예약', Icon: CalendarDays }],
  { name: 'settings', label: '설정', Icon: Settings2 },
];

function Navigation({ active, onTab }: { active: string; onTab: (name: string) => void }) {
  const { colors: c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const tabWidth = width / items.length;
  const index = Math.max(0, items.findIndex(item => item.name === active));
  const indicator = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring((index + 0.5) * tabWidth - 24, motion.spring) }],
  }), [index, tabWidth]);
  return <View style={{ paddingBottom: Math.max(bottom, 6), backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.border }}>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: 560 }}>
      {!!width && <Animated.View style={[{ position: 'absolute', width: 48, height: 4, borderRadius: 4, backgroundColor: c.primary }, indicator]}/>}
      {items.map(({ name, Icon, label }) => {
        const selected = active === name;
        const color = selected ? c.primary : c.muted;
        return <Touch key={name} accessibilityLabel={label} accessibilityRole="tab" accessibilityState={{ selected }}
          onPress={() => onTab(name)} style={{ flex: 1, paddingTop: 12, paddingBottom: 4, alignItems: 'center', gap: 4 }}>
          <Icon size={22} color={color} strokeWidth={selected ? 2.4 : 1.7} fill={selected ? c.soft : 'transparent'}/>
          <T color={color} size={12} bold={selected}>{label}</T>
        </Touch>;
      })}
    </View>
  </View>;
}

export default function TabLayout() {
  return <Tabs screenOptions={{ headerShown: false }} tabBar={({ state, navigation }) =>
    <Navigation active={state.routes[state.index]!.name} onTab={name => {
      const route = state.routes.find(item => item.name === name);
      if (!route) return;
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!event.defaultPrevented) navigation.navigate(name);
    }}/>}>
    <Tabs.Screen name="index" options={{ title: '홈' }}/>
    <Tabs.Screen name="places" options={{ title: '장소' }}/>
    <Tabs.Screen name="reservations" options={{ title: '내 예약', href: api ? null : undefined }}/>
    <Tabs.Screen name="settings" options={{ title: '설정' }}/>
  </Tabs>;
}
