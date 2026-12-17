import { Avatar } from '../../src/components/People';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Touch, Row, Empty, Screen, T } from '../../src/components/ui';
import { TimetableGrid } from '../../src/components/TimetableGrid';
import { useApp } from '../../src/state/AppProvider';
import { api } from '../../src/data/api';
import { RequestFeedback } from '../../src/components/ApiUi';
import { useGroup, useTask } from '../../src/state/apiHooks';
import { SlotKey } from '../../src/domain/model';
import { useTheme } from '../../src/theme/theme';
import { useAuth } from '../../src/state/AuthProvider';
import { canEditMember, joinedMembers } from '../../src/domain/auth';
export default function Timetable() {
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>(); const { update } = useApp(); const { colors: c } = useTheme();
  const { group, loading, error, reload } = useGroup(id);
  const task = useTask();
  const [failedSlot, setFailedSlot] = useState<{ memberId: string; busy: SlotKey[] }>();
  const [memberId, setMemberId] = useState<string>();
  const members = group ? joinedMembers(group) : [];
  const member = members.find(m => m.id === memberId) ?? members.find(m => m.userId === session?.user.id) ?? members[0];
  const editable = !api || !!member && canEditMember(member, session?.user.id);
  if (api && (loading || error)) return <Screen back title="시간표"><RequestFeedback loading={loading} error={error} retry={reload}/></Screen>;
  if (!group || !member) return <Screen back title="시간표"><Empty title="모임이 없어요" description="홈에서 모임을 먼저 만들어 주세요."/></Screen>;
  function saveSlot(change: { memberId: string; busy: SlotKey[] }) {
    const server = api;
    if (!server) return;
    setFailedSlot(change);
    void task.run(async () => {
      await server.updateMember(id, change.memberId, { busy: change.busy });
      setFailedSlot(undefined);
      reload();
    });
  }
  function toggle(key: SlotKey) {
    if (!member || !editable || task.busy || failedSlot) return;
    const busy = member.busy.includes(key) ? member.busy.filter(value => value !== key) : [...member.busy, key];
    if (api) saveSlot({ memberId: member.id, busy });
    else update(data => ({
      ...data,
      groups: data.groups.map(group => group.id === id ? {
        ...group, updatedAt: new Date().toISOString(),
        members: group.members.map(value => value.id === member.id ? { ...value, busy } : value),
      } : group),
    }));
  }
  return <Screen back title="팀원별 시간표">
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {members.map((m, i) => <Touch key={m.id} accessibilityLabel={m.name || '팀원'} accessibilityState={{ selected: m.id === member.id }}
        onPress={() => setMemberId(m.id)} style={{ padding: 10, borderRadius: 18, borderWidth: 1,
          borderColor: m.id === member.id ? c.primary : c.border, backgroundColor: m.id === member.id ? c.soft : c.surface }}>
        <Row style={{ gap: 8 }}><Avatar name={m.name} index={i}/><View><T bold size={14}>{m.name || '팀원'}</T>
          <T muted size={12}>{m.busy.length ? '수업 ' + m.busy.length + '칸' : '등록 수업 없음'}</T></View></Row>
      </Touch>)}
    </ScrollView>
    {editable && <T muted size={14}>매주 수업이 있는 칸을 눌러 주세요.</T>}
    {!editable && <T muted>다른 계정 팀원의 시간표는 조회만 할 수 있어요.</T>}
    <View style={{ gap: 18 }}><T size={13} bold>{member.name || '팀원'}의 시간표 <T size={12} muted>· {member.busy.length}개 수업 블록</T></T>
      <TimetableGrid disabled={!editable || task.busy || !!failedSlot} cell={key => ({ label: member.busy.includes(key) ? '수업' : '공강', background: member.busy.includes(key) ? c.primary : c.surface, textColor: member.busy.includes(key) ? c.onPrimary : c.muted, description: member.busy.includes(key) ? '수업 있음, 누르면 공강' : '공강, 누르면 수업 있음' })} onPress={toggle}/>
    </View><T size={12} muted>1–6교시는 각각 90분이며 {api ? '서버에' : '기기에'} 자동 저장돼요.</T>
    <RequestFeedback loading={task.busy} error={task.error} retry={failedSlot ? () => saveSlot(failedSlot) : undefined}/>
    {failedSlot && !task.busy && <Button variant="ghost" onPress={() => { setFailedSlot(undefined); task.clearError(); reload(); }}>서버 시간표 다시 불러오기</Button>}
    <Button disabled={task.busy || !!failedSlot} onPress={() => router.push({ pathname: '/availability/[id]', params: { id } })}>공통 공강 확인하기</Button>
  </Screen>;
}
