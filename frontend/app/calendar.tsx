import { CalendarDays, MapPin } from 'lucide-react-native';
import { useTheme } from '../src/theme/theme';
import React, { useCallback, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { startActivityAsync } from 'expo-intent-launcher';
import { openBrowserAsync } from 'expo-web-browser';
import { Button, Card, Chip, Empty, Field, Row, Screen, T } from '../src/components/ui';
import { RequestFeedback } from '../src/components/ApiUi';
import { GoogleCalendarSave } from '../src/components/GoogleCalendarSave';
import { api, usesGoogleCalendarSave } from '../src/data/api';
import { calendarRange, calendarTimes, kstDateAt } from '../src/domain/apiDates';
import { hourLabel } from '../src/domain/model';
import { useResource, useTask } from '../src/state/apiHooks';

const FLAG_ACTIVITY_NEW_TASK = 0x10000000;
type CalendarParams = { place?: string; date?: string; hour?: string; reservation?: string; roomId?: string; placeId?: string };

export default function CalendarEvent() {
  const params = useLocalSearchParams<CalendarParams>();
  return api && params.reservation === '1'
    ? <ReservationCalendar key={JSON.stringify([params.placeId, params.roomId, params.place, params.date, params.hour])} {...params}/>
    : <MeetingCalendar {...params}/>;
}

function ReservationCalendar({ place, date, hour, roomId, placeId }: CalendarParams) {
  const initialHour = Number(hour);
  const hasTime = !!calendarTimes(date ?? '', initialHour);
  const [selectedId, setSelectedId] = useState(roomId);
  const [day, setDay] = useState(date ?? kstDateAt());
  const [from, setFrom] = useState(hasTime ? String(initialHour).padStart(2, '0') + ':00' : '');
  const [to, setTo] = useState(hasTime ? String(initialHour + 1) + ':00' : '');
  const rooms = useResource(useCallback(signal => api?.rooms(signal), []));
  const listed = rooms.value?.filter(room => !placeId || room.placeId === placeId);
  const room = listed?.find(value => selectedId ? value.id === selectedId : value.fullName === place);
  const times = calendarRange(day.trim(), from.trim(), to.trim());

  return <Screen back title="집현전 예약 기록">
    <T muted>중앙도서관 앱에서 확정한 호실과 시간을 선택하고 캘린더에 일정을 저장해 주세요.</T>
    <Card>
      <T bold>예약 호실</T>
      <RequestFeedback loading={rooms.loading} error={rooms.error} retry={rooms.reload}/>
      {listed?.length === 0 && <T muted>조회할 수 있는 호실이 없어요.</T>}
      {listed && listed.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {listed.map(value => <Chip key={value.id} label={value.name} accessibilityLabel={value.fullName}
          selected={room?.id === value.id} onPress={() => setSelectedId(value.id)}/>)}
      </View>}
      <T bold>예약 날짜</T>
      <Field value={day} onChangeText={setDay} autoCorrect={false} maxLength={10} accessibilityLabel="예약 날짜" placeholder="YYYY-MM-DD"/>
      <Row>
        <View style={{ flex: 1, gap: 8 }}>
          <T bold size={14}>시작 시간</T>
          <Field value={from} onChangeText={setFrom} autoCorrect={false} maxLength={5} accessibilityLabel="시작 시간" placeholder="14:00"/>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <T bold size={14}>종료 시간</T>
          <Field value={to} onChangeText={setTo} autoCorrect={false} maxLength={5} accessibilityLabel="종료 시간" placeholder="16:00"/>
        </View>
      </Row>
      <T muted size={13}>한국 시간 기준 · 24시간 형식</T>
    </Card>
    {room && times ? <CalendarActions kind="reservation" title="집현전 예약 · KW Meet" place={room.fullName} times={times}
      description="중앙도서관 앱에서 확정한 집현전 예약 일정입니다."/> :
      rooms.value && <T muted>호실과 날짜를 선택하고, 종료 시간을 시작 시간보다 늦게 설정해 주세요.</T>}
  </Screen>;
}

function MeetingCalendar(params: CalendarParams) {
  const { colors: c } = useTheme();
  const { place, date, hour } = params;
  const times = calendarTimes(date ?? '', Number(hour));
  if (!times || !place) return <Screen back title="일정 추가"><Empty title="일정 정보가 없어요" description="추천 장소에서 다시 선택해 주세요."/></Screen>;

  return <Screen back title="일정 추가">
    <Card>
      <T size={22} bold>KW Meet 모임</T>
      <Row><CalendarDays size={20} color={c.primary}/><T style={{ flex: 1 }}>{date} · {hourLabel(Number(hour))} (한국 시간)</T></Row>
      <Row><MapPin size={20} color={c.primary}/><T style={{ flex: 1 }}>{place}</T></Row>
    </Card>
    <CalendarActions kind="meeting" title="KW Meet 모임" place={place} times={times}
      description="KW Meet에서 고른 모임 일정입니다. 집현전 예약은 중앙도서관 앱에서 진행해 주세요."/>
    {api && <Button variant="outline" onPress={() => router.push({
      pathname: '/calendar', params: { ...params, reservation: '1' },
    })}>확정한 집현전 예약 기록</Button>}
    <Button variant="ghost" onPress={() => router.back()}>나중에 하기</Button>
  </Screen>;
}

function CalendarActions({ kind, title, place, times, description }: {
  kind: 'meeting' | 'reservation';
  title: string; place: string; times: { start: number; end: number }; description: string;
}) {
  const task = useTask();
  const utc = (timestamp: number) => new Date(timestamp).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const query = new URLSearchParams({
    action: 'TEMPLATE', text: title, details: description, location: place,
    dates: utc(times.start) + '/' + utc(times.end), ctz: 'Asia/Seoul',
  });
  const url = 'https://calendar.google.com/calendar/render?' + query.toString();

  async function openGoogle() {
    try {
      if (Platform.OS === 'android') {
        await openBrowserAsync(url);
        return;
      }
      await Linking.openURL(url);
    } catch {
      throw new Error('Google 캘린더를 열 수 없어요. 브라우저 설정을 확인해 주세요.');
    }
  }

  async function openDevice() {
    try {
      await startActivityAsync('android.intent.action.INSERT', {
        data: 'content://com.android.calendar/events',
        type: 'vnd.android.cursor.dir/event',
        flags: FLAG_ACTIVITY_NEW_TASK,
        extra: { title, eventLocation: place, description, beginTime: times.start, endTime: times.end },
      });
    } catch {
      await openGoogle();
    }
  }

  return <>
    {usesGoogleCalendarSave && <GoogleCalendarSave event={{
      kind, location: place, start: new Date(times.start).toISOString(), end: new Date(times.end).toISOString(),
    }}/>}
    <RequestFeedback loading={task.busy} error={task.error}/>
    <Button variant={usesGoogleCalendarSave ? "outline" : "default"} disabled={task.busy} onPress={() => void task.run(openGoogle)}>Google 캘린더에서 작성</Button>
    {Platform.OS === 'android' && <Button variant="outline" disabled={task.busy} onPress={() => void task.run(openDevice)}>기기 캘린더로 열기</Button>}
  </>;
}
