import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { api } from '../data/api';
import { kstDateAt } from '../domain/apiDates';
import { useResource } from '../state/apiHooks';
import { DateChoices, RequestFeedback } from './ApiUi';
import { Badge, Entry, Touch, Row, Card, Section, T } from './ui';

const states = { past: '지난 시간', occupied: '시연 점유', available: '시연 빈 시간' };

export function RoomAvailability({ placeId }: { placeId: string }) {
  const { colors: c } = useTheme();
  const [expanded, setExpanded] = useState<string>();
  const [date, setDate] = useState(kstDateAt);
  const rooms = useResource(useCallback(signal => api?.rooms(signal), []));
  const availability = useResource(useCallback(signal => api?.roomAvailability(date, undefined, signal), [date]));
  const listed = rooms.value?.filter(room => room.placeId === placeId);
  return <>
    <Section title="호실별 시연 가능 시간"/>
    <T size={13} muted>실제 가능 시간과 예약은 중앙도서관 앱에서 확인해 주세요.</T>
    <DateChoices label="조회 날짜" value={date} onChange={setDate}/>
    <RequestFeedback loading={rooms.loading} error={rooms.error} retry={rooms.reload}/>
    <RequestFeedback loading={availability.loading} error={availability.error} retry={availability.reload}/>
    {!!listed?.length && <Card style={{ paddingVertical: 8, gap: 0 }}>
      {listed.map((room, index) => {
        const slots = availability.value?.find(entry => entry.roomId === room.id)?.slots ?? [];
        const count = slots.filter(slot => slot.selectable).length;
        const open = expanded === room.id;
        const Icon = open ? ChevronUp : ChevronDown;
        return <View key={room.id} style={{ borderTopWidth: index ? 1 : 0, borderColor: c.border }}>
          <Touch accessibilityState={{ expanded: open }} onPress={() => setExpanded(open ? undefined : room.id)}>
            <Row style={{ minHeight: 64, gap: 8 }}>
              <View style={{ flex: 1 }}>
                <T bold>{room.fullName}</T><T size={12} muted>{room.capacity}인실</T>
              </View>
              {!!slots.length && <T size={13} color={count ? c.success : c.muted}>빈 시간 {count}개</T>}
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
