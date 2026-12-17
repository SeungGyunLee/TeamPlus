import React from 'react';
import { View } from 'react-native';
import { CalendarDays, Laptop, Plug, UsersRound, Volume1 } from 'lucide-react-native';
import { Candidate } from '../data/api';
import { useTheme } from '../theme/theme';
import { Badge, Parallax, Row, T } from './ui';
import { Interior } from './CampusArt';

export function Match({ candidate, rank, detail }: { candidate: Candidate; rank: number; detail?: boolean }) {
  const { colors: c } = useTheme();
  const { room, status, score } = candidate;
  const illustration = <Interior variant={Number(room.id.replace(/\D/g,''))}/>;
  const features = [
    { Icon: UsersRound, label: room.capacity + '인실' },
    { Icon: Volume1, label: room.noiseLevel === 'quiet' ? '조용함' : '일반 소음' },
    { Icon: Plug, label: room.hasOutlet ? '콘센트 있음' : '콘센트 없음' },
    { Icon: Laptop, label: room.laptopSpace ? '노트북 공간 있음' : '노트북 공간 없음' },
  ];
  return <>
    <View style={{ aspectRatio: detail ? 1.8 : 2.5, overflow: 'hidden', borderRadius: 18 }}>
      {detail ? <Parallax>{illustration}</Parallax> : illustration}
      <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: c.hero, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6 }}>
        <T color={c.heroInk} bold size={13}>추천 {rank}위</T>
      </View>
    </View>
    <View style={{ gap: 8 }}>
      <Row>
        <T size={21} bold style={{ flex: 1 }}>{room.fullName}</T>
        <T color={c.primary} size={20} bold>{score}<T size={12} muted> / 100점</T></T>
      </Row>
      <Row style={{ gap: 6 }}><CalendarDays size={16} color={c.primary}/><T size={14}>{candidate.date} · {candidate.label}</T></Row>
      <Badge tone={status === 'green' ? 'success' : 'warning'}>{status === 'green' ? '전원 가능 · 조건 충족' : '조건 또는 일정 조정 필요'}</Badge>
    </View>
    <Row style={{ flexWrap: 'wrap', gap: 10 }}>
      {features.map(({ Icon, label }) => <Row key={label} style={{ width: '47%', gap: 6 }}>
        <Icon size={16} color={c.muted}/><T size={13} muted style={{ flex: 1 }}>{label}</T>
      </Row>)}
    </Row>
    {!!candidate.reason && <View style={{ borderLeftWidth: 3, borderColor: c.primary, paddingLeft: 12, gap: 4 }}>
      <T size={13} color={c.primary} bold>추천 이유</T><T size={14}>{candidate.reason}</T>
    </View>}
  </>;
}
