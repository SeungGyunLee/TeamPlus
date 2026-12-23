import { People } from '../src/components/People';
import { CalendarDays, Clock3, Ticket, TriangleAlert } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Touch, Button, Card, Chip, Empty, Entry, Row, Screen, Section, T } from '../src/components/ui';
import { Confirm } from '../src/components/Confirm';
import { useApp } from '../src/state/AppProvider';
import { useTheme } from '../src/theme/theme';
import { book, isOccupied } from '../src/domain/booking';
import { dateAt, HOURS, hourLabel, localDate, ROOMS } from '../src/domain/model';
import { api } from '../src/data/api';
import { RoomAvailability } from '../src/components/RoomAvailability';
import { LibraryLink } from '../src/components/LibraryLink';

export default function Booking() {
  const params = useLocalSearchParams<{ date?: string; room?: string }>();
  if (api) return <Screen back title="집현전"><RoomAvailability placeId="jiphyeon" initialDate={params.date} initialRoom={params.room}/><LibraryLink/></Screen>;
  return <DemoBooking/>;
}

function DemoBooking() {
  const { data, update, saving, saveError, retrySave } = useApp(); const { colors: c } = useTheme();
  const [groupId, setGroupId] = useState(data?.groups[0]?.id ?? ''); const [roomId, setRoomId] = useState(ROOMS[0]!.id);
  const [date, setDate] = useState(dateAt(1)); const [hour, setHour] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false); const [success, setSuccess] = useState(false); const [error, setError] = useState('');
  if (!data) return null;
  const group = data.groups.find(g => g.id === groupId) ?? data.groups[0]; const room = ROOMS.find(r => r.id === roomId)!;
  if (!group) return <Screen back title="집현전 가상 예약"><Empty title="모임이 먼저 필요해요" description="홈에서 모임을 만들고 팀원을 추가해 주세요."/><Button onPress={() => router.replace('/')}>홈으로</Button></Screen>;
  function submit() {
    if (hour === null || !group) return;
    try { update(d => book(d, { groupId: group.id, roomId, date, hour })); setConfirm(false); setSuccess(true); setError(''); }
    catch (e) { setConfirm(false); setError(e instanceof Error ? e.message : '예약에 실패했어요.'); setHour(null); }
  }
  function resetSelection() { setHour(null); setError(''); }
  if (success) return <Screen back title="가상 예약">
    <Entry><Card style={{ gap: 20 }}>
      <Row>
        {saveError ? <TriangleAlert color={c.warning}/> : <Ticket color={c.primary} size={28}/>}
        <T size={20} bold accessibilityLiveRegion="polite">{saveError ? '저장하지 못했어요' : saving ? '예약 저장 중' : '가상 예약 완료'}</T>
      </Row>
      <View style={{ borderTopColor: c.border, borderTopWidth: 1, paddingTop: 20, gap: 12 }}>
        <T size={26} bold>집현전 {room.name}</T>
        <Row><CalendarDays color={c.primary} size={18}/><T>{date}</T></Row>
        <Row><Clock3 color={c.primary} size={18}/><T>{hourLabel(hour!)}</T></Row>
        <Row><People members={group.members} limit={3}/><T style={{ flex: 1 }}>{group.name} · {group.members.length}명</T></Row>
      </View>
      <T size={13} muted>기기에서만 사용하는 가상 예약입니다. 실제 집현전 예약은 도서관 앱에서 진행해 주세요.</T>
    </Card></Entry>
    {saveError ? <Button onPress={retrySave}>저장 다시 시도</Button> :
      <Button disabled={saving} onPress={() => router.replace('/reservations')}>내 가상 예약 보기</Button>}
    <Button variant="outline" onPress={() => { setSuccess(false); resetSelection(); }}>다른 시간 예약</Button>
  </Screen>;
  return <Screen back title="집현전 가상 예약">
    <T muted size={14}>호실과 운영시간은 예시이며 실제 예약 효력은 없습니다.</T>
    <Section title="모임 선택"/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{data.groups.map(g => <Chip key={g.id} label={`${g.name || '모임'} · ${g.members.length}명`} selected={g.id === group.id} onPress={() => { setGroupId(g.id); resetSelection(); }}/>)}</ScrollView>
    <Section title="인실 · 호실"/><Row style={{ flexWrap: 'wrap', gap: 8 }}>{ROOMS.map(r => <Chip key={r.id} label={`${r.capacity}인실 · ${r.name}`} selected={r.id === roomId} onPress={() => { setRoomId(r.id); resetSelection(); }}/>)}</Row>
    {group.members.length > room.capacity && <T size={13} color={c.warning}>모임 {group.members.length}명이 함께 들어갈 수 있는 인실을 선택해 주세요.{group.members.length > 8 ? ' 가상 예약은 최대 8명까지 가능합니다.' : ''}</T>}
    <Section title="날짜 선택" extra="오늘부터 30일"/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{Array.from({ length: 30 }, (_, i) => dateAt(i)).map(d => { const day = new Date(`${d}T12:00:00`); return <Chip key={d} label={`${d.slice(5).replace('-', '/')} ${['일','월','화','수','목','금','토'][day.getDay()]}`} accessibilityLabel={`예약 날짜 ${d}`} selected={date === d} onPress={() => { setDate(d); resetSelection(); }}/>; })}</ScrollView>
    <Section title="시간 선택" extra="1시간 단위"/><T size={12} muted>{date} · {room.name} · 수업 교시와 별개로 운영되는 가상 슬롯입니다.</T>
    <View style={{ gap: 10, flexDirection: 'row', flexWrap: 'wrap' }}>{HOURS.map(h => {
      const mine = data.reservations.some(r => r.status === 'active' && r.roomId === roomId && r.date === date && r.hour === h);
      const occupied = isOccupied(data.reservations, { groupId: group.id, roomId, date, hour: h });
      const past = date < localDate() || (date === localDate() && h <= new Date().getHours());
      const groupConflict = data.reservations.some(r => r.status === 'active' && r.groupId === group.id && r.date === date && r.hour === h);
      const disabled = occupied || past || groupConflict || group.members.length > room.capacity;
      const label = past ? '지난 시간' : mine ? '내 예약' : occupied ? '예약됨' : groupConflict ? '모임 예약 있음' : '예약 가능';
      const selected = hour === h;
      return <Touch key={h} accessibilityState={{ selected, disabled }} disabled={disabled}
        accessibilityLabel={hourLabel(h) + ' ' + label} onPress={() => { setHour(h); setError(''); }}
        style={{ flexGrow: 1, flexBasis: '45%', padding: 12, gap: 4, borderRadius: 16,
          backgroundColor: selected ? c.primary : disabled ? c.elevated : c.surface }}>
        <T size={15} bold color={selected ? c.onPrimary : disabled ? c.muted : c.foreground}>{hourLabel(h)}</T>
        <T size={12} color={selected ? c.onPrimary : disabled ? c.muted : c.success}>{selected ? '선택됨' : label}</T>
      </Touch>;
    })}</View>
    {error !== '' && <Card style={{ backgroundColor: c.warningBg }}><T accessibilityRole="alert" color={c.warning}>{error}</T></Card>}
    <Button disabled={hour === null || group.members.length > room.capacity} onPress={() => setConfirm(true)}>선택한 시간 확인</Button>
    <Confirm visible={confirm} title="가상 예약을 확정할까요?" confirmLabel="가상 예약 확정" onCancel={() => setConfirm(false)} onConfirm={submit}><T bold>집현전 {room.name} · {room.capacity}인실</T><T>{date}{'\n'}{hour !== null ? hourLabel(hour) : ''}</T><T muted>{group.name} · {group.members.length}명</T><T size={12} muted>실제 예약 효력은 없습니다. 내 예약에서 언제든 취소할 수 있어요.</T></Confirm>
  </Screen>;
}
