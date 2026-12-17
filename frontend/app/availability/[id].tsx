import { Sheet } from '../../src/components/Sheet';
import { Avatar, People } from '../../src/components/People';
import { kstDateAt } from '../../src/domain/apiDates';
import { ChevronRight, Check } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { Badge, Button, Card, Empty, Row, Screen, Section, Segments, T, Touch } from '../../src/components/ui';
import { TimetableGrid } from '../../src/components/TimetableGrid';
import { api } from '../../src/data/api';
import type { AvailabilityBlock } from '../../src/data/api';
import { useGroup, useResource } from '../../src/state/apiHooks';
import { RequestFeedback } from '../../src/components/ApiUi';
import { useTheme } from '../../src/theme/theme';
import { rankedAvailability } from '../../src/domain/availability';
import { selectedAvailability, selectedParticipants } from '../../src/domain/collaboration';
import { DAYS, PERIODS, SlotKey } from '../../src/domain/model';
import { joinedMembers } from '../../src/domain/auth';
export default function Availability() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { colors: c } = useTheme();
  const groupResource = useGroup(id);
  const availability = useResource(useCallback(signal => api?.availability(id, signal), [id]));
  const [selected, setSelected] = useState<SlotKey | null>(null); const [showAll, setShowAll] = useState(false);
  const [onlyFull, setOnlyFull] = useState(false);
  const [simulation, setSimulation] = useState(false);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const group = groupResource.group ? { ...groupResource.group, members: joinedMembers(groupResource.group) } : undefined;
  const failure = groupResource.error || availability.error;
  if (api && (failure || groupResource.loading || availability.loading)) return <Screen back title="공통 공강">
    <RequestFeedback loading={!failure && (groupResource.loading || availability.loading)} error={failure} retry={() => { groupResource.reload(); availability.reload(); }}/>
  </Screen>;
  if (!group) return <Screen back title="공통 공강"><Empty title="모임이 없어요" description="홈에서 모임을 선택해 주세요."/></Screen>;
  const blocks: AvailabilityBlock[] = api ? availability.value?.blocks ?? [] : rankedAvailability(group).map(block => ({
    key: block.key, day: block.day, period: block.period, periodLabel: PERIODS[block.period]!, count: block.count, total: block.total,
    level: block.count === block.total ? 'full' : block.count > 0 ? 'partial' : 'none',
    availableMemberIds: block.available.map(member => member.id), unavailableMemberIds: block.unavailable.map(member => member.id),
  }));
  const memberIds = group.members.map(member => member.id);
  const includedIds = selectedParticipants(memberIds, excludedIds);
  const projected = simulation ? selectedAvailability(blocks, includedIds) : blocks;
  const newlyFree = new Set(projected.filter(block => block.level === 'full' && blocks.find(original => original.key === block.key)?.level !== 'full').map(block => block.key));
  const ranked = projected.map(block => ({
    ...block,
    available: group.members.filter(member => block.availableMemberIds.includes(member.id)),
    unavailable: group.members.filter(member => block.unavailableMemberIds.includes(member.id)),
  }));
  const result = ranked.find(slot => slot.key === selected) ?? ranked[0];
  if (!result) return <Screen back title="공통 공강"><Empty title="공강 결과가 없어요" description="시간표를 확인한 뒤 다시 열어 주세요."/></Screen>;
  const full = ranked.filter(slot => slot.level === 'full').length;
  const displayed = onlyFull ? ranked.filter(slot => slot.level === 'full') : ranked;
  function recommend() {
    const today = new Date(kstDateAt() + 'T00:00:00Z').getUTCDay();
    const date = kstDateAt((result!.day + 1 - today + 7) % 7);
    setSelected(null);
    if (api) router.push({ pathname: '/recommend/[id]', params: { id, dateFrom: date, dateTo: date, slot: PERIODS[result!.period] } });
    else router.push('/places');
  }
  return <Screen back title="공통 공강">
    <Row style={{ justifyContent: 'space-between' }}>
      <View style={{ flex: 1, gap: 4 }}>
        <T muted numberOfLines={1}>{group.name} · {result.total}명</T>
        <Row style={{ gap: 6, alignItems: 'center' }}>
          <T bold size={20}>전원 가능</T>
          <View style={{ overflow: 'hidden' }}>
            <Animated.View key={full} entering={FadeInDown.duration(190)} exiting={FadeOutUp.duration(120)}>
              <T size={30} bold color={c.primary}>{full}개</T>
            </Animated.View>
          </View>
        </Row>
      </View>
      <People members={group.members.filter(m => !simulation || includedIds.includes(m.id))} limit={3} ring={c.background}/>
    </Row>
    <Segments labels={['전체 팀원','참석자 선택']} index={Number(simulation)} onChange={index => setSimulation(!!index)}/>
    {simulation && <Card style={{ padding: 16, gap: 12 }}>
      <Row style={{ flexWrap: 'wrap', gap: 8 }}>
        {group.members.map(member => {
          const checked = includedIds.includes(member.id);
          const disabled = checked && includedIds.length === 1;
          return <Touch key={member.id} accessibilityRole="checkbox" accessibilityLabel={member.name + ' 참석'}
            accessibilityState={{ checked, disabled }} disabled={disabled}
            onPress={() => setExcludedIds(current => {
              const selectedIds = selectedParticipants(memberIds, current);
              const next = selectedIds.includes(member.id) ? selectedIds.filter(id => id !== member.id) : [...selectedIds, member.id];
              return next.length ? memberIds.filter(id => !next.includes(id)) : current;
            })}
            style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 24,
              backgroundColor: checked ? c.soft : c.elevated }}>
            <Row style={{ gap: 4 }}>{checked && <Check size={16} color={c.primary}/>}<T bold={checked}>{member.name}</T></Row>
          </Touch>;
        })}
      </Row>
      <Row><T size={13} color={c.success} style={{ flex: 1 }}>선택 인원 기준 추가 공강 +{newlyFree.size}개</T>
        <Button size="sm" variant="ghost" onPress={() => setExcludedIds([])}>전원 선택</Button>
      </Row>
    </Card>}
    <View style={{ gap: 14 }}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        {[['전원', c.primary], ['일부', c.partial], ['불가', c.border]].map(([label, bg]) =>
          <Row key={label} style={{ gap: 5 }}><View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: bg }}/><T size={12} muted>{label}</T></Row>)}
        <T size={12} muted>참석 가능 / 전체</T>
      </Row>
      <TimetableGrid cell={key => {
        const slot = ranked.find(s => s.key === key);
        if (!slot) return { label: '—', background: c.surface, textColor: c.muted, description: '데이터 없음' };
        const all = slot.level === 'full';
        const partial = slot.level === 'partial';
        return {
          label: `${slot.count}/${slot.total}${newlyFree.has(key) ? '+' : ''}`,
          background: all ? c.primary : partial ? slot.count * 2 >= slot.total ? c.partial : c.soft : c.occupied,
          textColor: all ? c.onPrimary : partial ? c.partialText : c.muted, selected: selected === key,
          description: `${slot.total}명 중 ${slot.count}명 참석 가능${newlyFree.has(key) ? ', 새로 함께 가능한 시간' : ''}`,
        };
      }} onPress={setSelected}/>
      <T size={13} muted>시간을 누르면 참석 가능한 팀원을 볼 수 있어요.</T>
    </View>
    <Section title="참석하기 좋은 시간" extra="참석 가능 인원순"/>
    <Segments labels={['전체 시간', '전원 가능만']} index={Number(onlyFull)} onChange={i => setOnlyFull(!!i)}/>
    {!!displayed.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>
      {displayed.slice(0, showAll ? 30 : 5).map(slot => <Touch key={slot.key} onPress={() => setSelected(slot.key)}>
        <Row style={{ minHeight: 56, flexWrap: 'wrap', gap: 8 }}>
          <T bold>{DAYS[slot.day]} {slot.period+1}교시</T><T size={14} muted style={{ flex: 1 }}>{PERIODS[slot.period]}</T>
          <T size={14} color={c.primary} bold>{slot.count}/{slot.total}명</T><ChevronRight size={16} color={c.muted}/>
        </Row>
      </Touch>)}
    </Card> : <T muted>전원이 함께할 수 있는 시간이 없어요.</T>}
    {displayed.length > 5 && <Button variant="outline" onPress={() => setShowAll(!showAll)}>{showAll ? '접기' : displayed.length + '개 시간 모두 보기'}</Button>}
    {api && <Button onPress={() => router.push({ pathname: '/recommend/[id]', params: { id } })}>전체 팀원으로 장소 추천</Button>}
    {selected && <Sheet close={() => setSelected(null)} title={DAYS[result.day] + '요일 ' + (result.period + 1) + '교시'}>
      <Row><T bold size={20}>{PERIODS[result.period]}</T><Badge>{result.count}/{result.total}명 가능</Badge></Row>
      {[...result.available, ...result.unavailable].map(member => {
        const free = result.available.includes(member);
        return <Row key={member.id}><Avatar name={member.name}/>
          <T bold style={{ flex: 1 }}>{member.name || '팀원'}</T>
          <T size={14} color={free ? c.success : c.muted}>{free ? '참석 가능' : '수업 있음'}</T>
        </Row>;
      })}
      {!!api && <T muted size={13}>가장 가까운 {DAYS[result.day]}요일과 선택한 시간을 추천 조건에 넣어요. 추천은 전체 팀원 기준이에요.</T>}
      <Button onPress={recommend}>{api ? '이 시간으로 장소 추천' : '캠퍼스 공간 둘러보기'}</Button>
    </Sheet>}
  </Screen>;
}
