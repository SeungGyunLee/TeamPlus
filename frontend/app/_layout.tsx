import '../global.css';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PortalHost } from '@rn-primitives/portal';
import { AppProvider, useApp } from '../src/state/AppProvider';
import { RecommendationProvider } from '../src/state/RecommendationProvider';
import { ShareProvider } from '../src/state/ShareProvider';
import { AuthProvider, useAuth } from '../src/state/AuthProvider';
import { api } from '../src/data/api';
import { ThemeProvider, useTheme } from '../src/theme/theme';
import { Button, Loading, Screen, T } from '../src/components/ui';
function Content() {
  const auth = useAuth();
  const { colors: c, isDark } = useTheme();
  const { loading, error, reload, saveError, saving, retrySave } = useApp();
  const [fontsLoaded, fontError] = useFonts({ Pretendard: require('../assets/fonts/Pretendard-Regular.otf'), 'Pretendard-SemiBold': require('../assets/fonts/Pretendard-SemiBold.otf') });
  useEffect(() => { void SystemUI.setBackgroundColorAsync(c.background).catch(() => {}); }, [c.background]);
  if (loading || (!fontsLoaded && !fontError)) return <Screen title="KW Meet"><Loading/></Screen>;
  if (error) return <Screen title="잠시 확인해 주세요"><T muted>{error}</T><Button onPress={() => void reload()}>다시 불러오기</Button></Screen>;
  if (api && !auth.ready) return <Screen title="로그인 확인">{auth.restoreError ? <><T accessibilityRole="alert">{auth.restoreError}</T><Button onPress={() => void auth.restore()}>로그인 다시 확인</Button><Button variant="outline" onPress={() => void auth.clearLocal()}>이 기기에서 로그아웃</Button></> : <Loading/>}</Screen>;
  return <><StatusBar style={isDark ? 'light' : 'dark'}/>{Platform.OS === 'android' && <NavigationBar style={isDark ? 'light' : 'dark'}/>}<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background }, animation: 'slide_from_right' }}>
    <Stack.Protected guard={!api || !!auth.session}>
      <Stack.Screen name="(tabs)"/><Stack.Screen name="group/[id]"/><Stack.Screen name="timetable/[id]"/><Stack.Screen name="availability/[id]"/><Stack.Screen name="place/[id]"/>
      <Stack.Screen name="recommend/[id]"/><Stack.Screen name="recommend-results/[id]"/><Stack.Screen name="recommend-detail/[id]"/><Stack.Screen name="assignments/[id]"/><Stack.Screen name="assignment/[id]"/><Stack.Screen name="calendar"/><Stack.Screen name="share"/><Stack.Screen name="invites"/>
    </Stack.Protected>
    <Stack.Protected guard={!!api && !auth.session}><Stack.Screen name="login"/></Stack.Protected>
    <Stack.Screen name="booking"/>
  </Stack>
    {(saveError || saving) && <View accessibilityLiveRegion="polite" style={{ backgroundColor: saveError ? c.warningBg : c.surface, padding: 12, borderTopWidth: 1, borderColor: c.border }}><T size={12} color={saveError ? c.warning : c.muted}>{saveError ?? '변경사항 저장 중…'}</T>{saveError && <Button size="sm" variant="ghost" onPress={retrySave}>저장 다시 시도</Button>}</View>}<PortalHost/></>;
}
function SessionContent() {
  const { session } = useAuth();
  return <RecommendationProvider key={session?.user.id ?? 'anonymous'}><ShareProvider><Content/></ShareProvider></RecommendationProvider>;
}
export default function RootLayout() { return <SafeAreaProvider><AppProvider><ThemeProvider><AuthProvider><SessionContent/></AuthProvider></ThemeProvider></AppProvider></SafeAreaProvider>; }
