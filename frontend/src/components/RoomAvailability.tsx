import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { api, liveRooms } from '../data/api';
import { kstDateAt } from '../domain/apiDates';
import { useResource } from '../state/apiHooks';
import { DateChoices, RequestFeedback } from './ApiUi';
import { Badge, Button, Entry, Touch, Row, Card, Section, T } from './ui';

const states = { past: '지난 시간', occupied: '이용 불가', available: '예약 가능' };

export function RoomAvailability({ placeId, initialRoom, initialDate }: { placeId: string; initialRoom?: string; initialDate?: string }) {
  const { colors: c } = useTheme();
  const [expanded, setExpanded] = useState(initialRoom);
  const [date, setDate] = useState(() => initialDate && Array.from({ length: 7 }, (_, i) => kstDateAt(i)).includes(initialDate) ? initialDate : kstDateAt());
  const rooms = useResource(useCallback(signal => api?.rooms(signal), []));
  const availability = useResource(useCallback(signal => api?.roomAvailability(date, undefined, signal).then(rows => ({
    rows, date, checked: new Date(Date.now() + 9 * 3600000).toISOString().slice(11, 16),
  })), [date]));
  const result = availability.value?.date === date ? availability.value : undefined;
  const listed = rooms.value?.filter(room => room.placeId === placeId);
  return <>
    <Section title={liveRooms ? '실시간 호실 현황' : '호실별 시연 가능 시간'} extra="09–19시"/>
    <T size={13} muted>{liveRooms ? '학교 예약 현황을 1시간 단위로 표시해요. 서버 캐시로 갱신이 늦어질 수 있어요. 최종 확인과 예약은 중앙도서관 앱에서 해 주세요.' : '시연 데이터입니다. 실제 현황은 중앙도서관 앱에서 확인해 주세요.'}</T>
    <DateChoices label="조회 날짜" value={date} onChange={setDate}/>
    {result && <Row style={{ justifyContent: 'space-between' }}>
      <T size={13} muted accessibilityLiveRegion="polite">서버 조회 {result.checked} · 한국 시간</T>
      <Button size="sm" variant="outline" onPress={availability.reload}>새로고침</Button>
    </Row>}
    <RequestFeedback loading={rooms.loading} error={rooms.error} retry={rooms.reload}/>
    <RequestFeedback loading={availability.loading} error={availability.error} retry={availability.reload}/>
    {result && !!listed?.length && <Card style={{ paddingVertical: 8, gap: 0 }}>
      {listed.map((room, index) => {
        const slots = result.rows.find(entry => entry.roomId === room.id)?.slots ?? [];
        const count = slots.filter(slot => slot.selectable).length;
        const open = expanded === room.id;
        const Icon = open ? ChevronUp : ChevronDown;
        return <View key={room.id} style={{ borderTopWidth: index ? 1 : 0, borderColor: c.border }}>
          <Touch accessibilityState={{ expanded: open }} onPress={() => setExpanded(open ? undefined : room.id)}>
            <Row style={{ minHeight: 64, gap: 8 }}>
              <View style={{ flex: 1 }}>
                <T bold>{room.fullName}</T><T size={12} muted>{room.capacity}인실</T>
              </View>
              {!slots.length ? <T muted size={13}>정보 없음</T> : <T size={13} color={count ? c.success : c.muted}>가능 {count}개</T>}
              <Icon size={18} color={c.muted}/>
            </Row>
          </Touch>
          {open && <Entry style={{ paddingBottom: 16, gap: 8 }}>
            <T size={13} muted>{room.noiseLevel === 'quiet' ? '조용함' : '일반 소음'} · 콘센트 {room.hasOutlet ? '있음' : '없음'} · 노트북 공간 {room.laptopSpace ? '있음' : '없음'}</T>
            {slots.map(slot => <Row key={slot.hour} style={{ justifyContent: 'space-between' }}>
              <T size={14}>{slot.label}</T><Badge tone={slot.selectable ? 'success' : 'muted'}>{states[slot.state]}</Badge>
            </Row>)}
          </Entry>}
        </View>;
      })}
    </Card>}
    {listed?.length === 0 && <T muted>조회할 수 있는 호실이 없어요.</T>}
  </>;
}
