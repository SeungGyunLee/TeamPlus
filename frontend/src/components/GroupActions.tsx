import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { CalendarDays, Clock3, NotebookPen, Sparkles } from 'lucide-react-native';
import { api } from '../data/api';
import { radius, useTheme } from '../theme/theme';
import { T, Touch } from './ui';

const actions = [
  { label: '시간표', name: '팀원별 시간표', Icon: CalendarDays, pathname: '/timetable/[id]' },
  { label: '공통 공강', name: '공통 공강 확인', Icon: Clock3, pathname: '/availability/[id]' },
  { label: '장소 추천', name: '조건으로 장소 추천', Icon: Sparkles, pathname: '/recommend/[id]' },
  { label: '과제 분석', name: '과제 공지 분석', Icon: NotebookPen, pathname: '/assignments/[id]' },
] as const;

export function GroupActions({ id }: { id: string }) {
  const { colors: c } = useTheme();
  return <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: radius.card, padding: 8 }}>
    {actions.slice(0, api ? 4 : 2).map(({ label, name, Icon, pathname }) =>
      <Touch key={pathname} accessibilityLabel={name} onPress={() => router.push({ pathname, params: { id } })}
        style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 10 }}>
        <Icon color={c.primary} size={22}/>
        <T bold size={13} style={{ textAlign: 'center' }}>{label}</T>
      </Touch>)}
  </View>;
}
