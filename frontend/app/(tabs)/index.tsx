import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronRight, Clock3, Mail, MapPin, Plus, Sparkles, Users } from 'lucide-react-native';
import { Entry, Parallax, Row, Screen, Section, T, Touch } from '../../src/components/ui';
import { Brand, People, Avatar } from '../../src/components/People';
import { CampusArt, Interior } from '../../src/components/CampusArt';
import { radius } from '../../src/theme/theme';
import { hourLabel, ROOMS, type Reservation } from '../../src/domain/model';
import { useApp } from '../../src/state/AppProvider';
import { useTheme } from '../../src/theme/theme';
import { rankedAvailability } from '../../src/domain/availability';
import { Group, NEW_GROUP_MEMBER_NAMES, uid } from '../../src/domain/model';
import { api } from '../../src/data/api';
import { DataSource, RequestFeedback } from '../../src/components/ApiUi';
import { useResource, useTask } from '../../src/state/apiHooks';
import { joinedMembers } from '../../src/domain/auth';
import { useAuth } from '../../src/state/AuthProvider';

export default function Home() {
  const { session } = useAuth();
  const { data, update, repository } = useApp(); const { colors: c } = useTheme();
  const list = useResource(useCallback(signal => api?.groups(signal), []));
  const task = useTask();
  const groups = api ? list.value ?? [] : data?.groups ?? [];
  const recent = groups.reduce<Group | undefined>((latest, group) =>
    !latest || group.updatedAt > latest.updatedAt ? group : latest, undefined);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const next = api ? undefined : data?.reservations.filter(item =>
    item.status === 'active' && startsAt(item) + 3600000 > now
  ).sort((a, b) => startsAt(a) - startsAt(b))[0];
  const featured = groups.find(group => group.id === next?.groupId) ?? recent;
  const spaces = useResource(useCallback(signal => api ? api.places(signal) : repository.places(), [repository]));
  function create() {
    const server = api;
    if (server) {
      void task.run(async () => {
        const group = await server.createGroup('새로운 모임', []);
        router.push({ pathname: '/group/[id]', params: { id: group.id } });
      });
      return;
    }
    const id = uid();
    const group: Group = { id, name: '새로운 모임', ownerId: 'local-owner', inviteCode: null, updatedAt: new Date().toISOString(), members: NEW_GROUP_MEMBER_NAMES.map(name => ({ id: uid(), name, busy: [] })) };
    update(d => ({ ...d, groups: [group, ...d.groups] }));
    router.push({ pathname: '/group/[id]', params: { id } });
  }

  const openFree = () => featured && router.push({ pathname: '/availability/[id]', params: { id: featured.id } });
  const openPlaces = () => api && featured
    ? router.push({ pathname: '/recommend/[id]', params: { id: featured.id } })
    : router.push('/places');
  const nickname = session?.user.nickname;
  return <Screen title="KW Meet" header={<Row style={{ justifyContent: 'space-between', minHeight: 44 }}>
    <Brand/>
    <Row style={{ gap: 8 }}>
      {api && <Touch accessibilityLabel="받은 초대" onPress={() => router.push('/invites')}
        style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}>
        <Mail size={23} strokeWidth={1.8} color={c.foreground}/>
      </Touch>}
      <Touch accessibilityLabel="내 설정" onPress={() => router.push('/settings')} hitSlop={5}>
        {nickname ? <Avatar name={nickname} size={38}/> : <View style={{ padding: 10, borderRadius: 30, backgroundColor: c.soft }}><Users size={19} color={c.primary}/></View>}
      </Touch>
    </Row>
  </Row>}>
    {api && <RequestFeedback loading={list.loading} error={list.error} retry={list.reload}/>}
    <RequestFeedback error={task.error}/>
    {(!api || !!list.value) && <Entry>
      <Touch disabled={task.busy} onPress={next ? () => router.push('/reservations') : featured ? openFree : create}
        accessibilityLabel={next ? '다음 가상 예약 보기' : featured ? '최근 모임 공통 공강 확인' : '새 모임 만들기'}
        style={{ borderRadius: radius.hero, overflow: 'hidden', backgroundColor: c.hero, minHeight: 214 }}>
        <Parallax><CampusArt/></Parallax>
        <View style={{ padding: 22, flexGrow: 1, justifyContent: 'space-between', gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Row style={{ gap: 6 }}><CalendarDays size={15} color={c.tint}/><T bold size={13} color={c.tint}>
              {next ? '다음 모임 · 가상 예약' : featured ? '최근 모임' : '모임 시작하기'}
            </T></Row>
            <T bold size={24} color={c.heroInk} numberOfLines={2} style={{ maxWidth: '61%' }}>
              {featured ? featured.name || '이름 없는 모임' : '첫 모임을\n만들어 보세요'}
            </T>
            {featured && <Row style={{ gap: 8 }}><People members={joinedMembers(featured)} ring={c.hero} limit={3}/>
              <T color={c.heroInk} size={13}>{joinedMembers(featured).length}명</T>
            </Row>}
            {next && <T color={c.heroInk} size={13}>{next.date.slice(5).replace('-', '/')} · {hourLabel(next.hour)}{'\n'}집현전 {ROOMS.find(room => room.id === next.roomId)?.name ?? next.roomId}</T>}
            {next && <View style={{ width: '49%', height: 4, backgroundColor: '#FFFFFF44', borderRadius: 4 }}>
              <View style={{ height: 4, borderRadius: 4, backgroundColor: c.heroInk,
                width: `${progressPercent(next, now)}%` }}/>
            </View>}
          </View>
          <Row style={{ gap: 6, alignSelf: 'flex-start', backgroundColor: c.heroInk, paddingHorizontal: 14, minHeight: 40, borderRadius: 24 }}>
            {next ? <T size={13} bold color={c.hero}>{countdown(next, now)}</T> :
              featured ? <RecentFreeCount group={featured}/> : <T size={14} bold color={c.hero}>새 모임 만들기</T>}
            <ArrowRight color={c.hero} size={16}/>
          </Row>
        </View>
      </Touch>
    </Entry>}
    {featured && <Entry index={1}><Row>
      <QuickAction title="공통 공강" caption="시간표 맞추기" onPress={openFree}/>
      <QuickAction place title={api ? 'AI 장소 추천' : '장소 찾기'} caption={api ? '조건으로 찾기' : '공간 둘러보기'} onPress={openPlaces}/>
    </Row></Entry>}
    {!!groups.length && <Entry index={2} style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 7 }}><Section title="나의 모임"/><T size={17} bold color={c.primary}>{groups.length}</T></Row>
        <Touch disabled={task.busy} accessibilityLabel="새 모임 만들기" onPress={create}>
          <Row style={{ gap: 4, minHeight: 44 }}><Plus size={16} color={c.primary}/><T size={14} color={c.primary} bold>새 모임</T></Row>
        </Touch>
      </Row>
      <View style={{ backgroundColor: c.surface, borderRadius: radius.card, paddingHorizontal: 16 }}>
        {groups.map((group, i) => {
          const members = joinedMembers(group);
          return <Touch key={group.id} accessibilityLabel={group.name + ' 관리'}
            onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}>
            <Row style={{ paddingVertical: 16, borderTopColor: c.border, borderTopWidth: i ? 1 : 0 }}>
              <View style={{ flex: 1, gap: 5 }}>
                <T size={17} bold numberOfLines={1}>{group.name || '이름 없는 모임'}</T>
                <T size={13} muted numberOfLines={1}>{members.length}명 · {members.map(m => m.name || '팀원').join(', ')}</T>
              </View>
              <People members={members} limit={3}/><ChevronRight color={c.secondary} size={18}/>
            </Row>
          </Touch>;
        })}
      </View>
    </Entry>}
    <Entry index={3} style={{ gap: 12 }}>
      <Touch onPress={() => router.push('/places')}><Row style={{ justifyContent: 'space-between', minHeight: 40 }}>
        <Section title="캠퍼스 공간"/><Row style={{ gap: 2 }}><T size={13} muted>전체 보기</T><ChevronRight color={c.muted} size={16}/></Row>
      </Row></Touch>
      <RequestFeedback loading={spaces.loading} error={spaces.error} retry={spaces.reload}/>
      <Row style={{ alignItems: 'flex-start' }}>
        {spaces.value?.slice(0, 2).map(place => <Touch key={place.id} style={{ flex: 1, gap: 8 }}
          onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}>
          <View style={{ aspectRatio: 1.5, overflow: 'hidden', borderRadius: 18 }}>
            <Interior place={place}/>
          </View>
          <T bold numberOfLines={2}>{place.name}</T>
        </Touch>)}
      </Row>
    </Entry>
    <DataSource/>
  </Screen>;
}

function startsAt(item: Reservation) {
  return new Date(item.date + 'T' + String(item.hour).padStart(2, '0') + ':00:00').getTime();
}

function progressPercent(item: Reservation, now: number) {
  const created = Date.parse(item.createdAt);
  if (!Number.isFinite(created)) return 0;
  const duration = Math.max(1, startsAt(item) - created);
  return Math.min(100, Math.max(0, 100 * (now - created) / duration));
}

function countdown(item: Reservation, now: number) {
  const minutes = Math.ceil((startsAt(item) - now) / 60000);
  if (minutes <= 0) return '진행 중 · 예약 보기';
  if (minutes >= 1440) return Math.floor(minutes / 1440) + '일 후 시작';
  return (minutes >= 60 ? Math.floor(minutes / 60) + '시간 ' : '') + (minutes % 60) + '분 후 시작';
}

function QuickAction({ place, title, caption, onPress }: { place?: boolean; title: string; caption: string; onPress: () => void }) {
  const { colors: c } = useTheme();
  const Icon = place ? api ? Sparkles : MapPin : Clock3;
  const color = place ? c.pine : c.primary;
  return <Touch onPress={onPress} style={{ flex: 1, alignSelf: 'stretch', backgroundColor: place ? c.sage : c.soft,
    borderRadius: radius.card, padding: 16, gap: 12 }}>
    <Row style={{ justifyContent: 'space-between' }}><Icon size={24} color={color}/><ArrowUpRight size={18} color={color}/></Row>
    <View style={{ gap: 2 }}><T bold color={color} size={17}>{title}</T><T size={13} color={color}>{caption}</T></View>
  </Touch>;
}

function RecentFreeCount({ group }: { group: Group }) {
  const { id } = group;
  const { colors: c } = useTheme();
  const availability = useResource(useCallback(signal => api?.availability(id, signal), [id]));
  const full = api ? availability.value?.fullCount
    : rankedAvailability(group).filter(slot => slot.count === slot.total).length;
  return <T size={14} bold color={c.hero}>{full === undefined ? '공통 공강 확인' : '전원 공강 ' + full + '개'}</T>;
}
