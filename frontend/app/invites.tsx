import React, { useCallback } from 'react';
import { router } from 'expo-router';
import { api } from '../src/data/api';
import { useAuth } from '../src/state/AuthProvider';
import { useResource, useTask } from '../src/state/apiHooks';
import { Badge, Button, Card, Empty, Row, Screen, T } from '../src/components/ui';
import { RequestFeedback } from '../src/components/ApiUi';

export default function Invites() {
  const { session } = useAuth();
  const list = useResource(useCallback(signal => api?.invites(signal), []));
  const task = useTask();
  return <Screen back title="받은 초대" eyebrow="JOIN YOUR TEAM">
    <T muted>{session?.user.email}로 받은 모임 초대입니다.</T>
    <RequestFeedback loading={list.loading} error={list.error} retry={list.reload}/>
    <RequestFeedback loading={task.busy} error={task.error}/>
    {list.value?.length === 0 && <Empty title="새로운 초대가 없어요" description="팀원이 내 이메일로 초대하면 여기에 표시됩니다."/>}
    {list.value?.map(invite => <Card key={invite.memberId}>
      <Badge>참여 요청</Badge><T bold size={22}>{invite.groupName}</T><T muted>{invite.inviterName || '팀원'}님의 초대 · 현재 {invite.memberCount}명 참여</T>
      <Row><Button disabled={task.busy} onPress={() => void task.run(async () => {
        const group = await api!.acceptInvite(invite.memberId);
        router.replace({ pathname: '/group/[id]', params: { id: group.id } });
      })}>수락</Button><Button variant="outline" disabled={task.busy} onPress={() => void task.run(async () => {
        await api!.declineInvite(invite.memberId); list.reload();
      })}>거절</Button></Row>
    </Card>)}
    <Button variant="outline" disabled={task.busy || list.loading} onPress={list.reload}>초대 새로고침</Button>
  </Screen>;
}
