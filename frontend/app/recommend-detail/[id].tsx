import { Match } from '../../src/components/Match';
import React, { useCallback } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../src/data/api';
import { RequestFeedback } from '../../src/components/ApiUi';
import { LibraryLink } from '../../src/components/LibraryLink';
import { Button, Card, Empty, Screen, T } from '../../src/components/ui';
import { useGroup, useResource } from '../../src/state/apiHooks';
import { useRecommendation } from '../../src/state/RecommendationProvider';
import { useShareDraft } from '../../src/state/ShareProvider';
import { meetingShareDraft } from '../../src/domain/collaboration';

export default function RecommendationDetail() {
  const { id, candidateId } = useLocalSearchParams<{ id: string; candidateId: string }>();
  const { result } = useRecommendation();
  const group = useGroup(id);
  const { setDraft } = useShareDraft();
  const candidate = result?.groupId === id ? result.response.candidates.find(item => item.candidateId === candidateId) : undefined;
  const placeId = candidate?.room.placeId;
  const place = useResource(useCallback(signal => placeId ? api?.place(placeId, signal) : undefined, [placeId]));
  if (!candidate) return <Screen back title="추천 장소"><Empty title="선택한 추천이 없어요" description="추천 목록에서 다시 선택해 주세요."/></Screen>;
  return <Screen back title="추천 장소 상세">
    <Match candidate={candidate} rank={(result?.response.candidates.indexOf(candidate) ?? 0) + 1} detail/>
    <RequestFeedback loading={place.loading} error={place.error} retry={place.reload}/>
    {place.value && <Card><T bold>{place.value.name} · {candidate.room.name}</T><T>{place.value.location}</T><T>{place.value.description}</T><T muted>{place.value.note}</T></Card>}
    <Button variant="outline" onPress={() => router.push({ pathname: '/booking', params: { date: candidate.date, room: candidate.room.id } })}>추천 날짜의 호실 현황 보기</Button>
    <LibraryLink/>
    <RequestFeedback loading={group.loading} error={group.error} retry={group.reload}/>
    <Button variant="outline" disabled={!group.group || group.loading || !!group.error} onPress={() => {
      if (!group.group) return;
      setDraft(meetingShareDraft(candidate, group.group, result?.context));
      router.push('/share');
    }}>모임 제안 공유</Button>
    <Button variant="outline" onPress={() => router.push({ pathname: '/calendar', params: {
      place: candidate.room.fullName, date: candidate.date, hour: String(candidate.hour),
      roomId: candidate.room.id, placeId: candidate.room.placeId,
    } })}>캘린더에 일정 추가</Button>
  </Screen>;
}
