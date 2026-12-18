import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../../src/theme/theme';
import { Match } from '../../src/components/Match';
import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { DataSource, RequestFeedback } from '../../src/components/ApiUi';
import { Entry, Card, Empty, Button, Screen, T, Touch, Row } from '../../src/components/ui';
import { useGroup } from '../../src/state/apiHooks';
import { useRecommendation } from '../../src/state/RecommendationProvider';

export default function RecommendationResults() {
  const { colors: c } = useTheme();
  const [expanded, setExpanded] = useState<string>();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { result } = useRecommendation();
  const group = useGroup(id);
  const response = result?.groupId === id ? result.response : undefined;
  const names = (ids: string[]) => ids.map(id => group.group?.members.find(member => member.id === id)?.name || '팀원').join(' · ') || '없음';

  return <Screen back title="장소 추천 결과">
    <DataSource/>
    <RequestFeedback loading={group.loading} error={group.error} retry={group.reload}/>
    {!response ? <Empty title="추천 결과가 없어요" description="조건 입력 화면으로 돌아가 추천을 요청해 주세요."/> : <>
      <T muted>{result?.from} ~ {result?.to}</T>
      {result?.requestedSlot && !response.timePreferenceApplied && <T size={14} color={c.primary}>
        선택한 시간({result.requestedSlot})이 적용되지 않아 다른 시간대도 포함될 수 있어요.
      </T>}
      <T size={13} muted>추천 이후 예약 현황이 바뀔 수 있어요. 예약은 중앙도서관 앱에서 진행해 주세요.</T>
      {response.reasonsSource === 'fallback' && <T muted>서버의 기본 추천 이유를 표시하고 있어요.</T>}
      {response.reasonsSource === 'partial' && <T muted>일부 추천에는 서버의 기본 이유가 표시돼요.</T>}
      {!response.candidates.length && <Empty title="맞는 장소를 찾지 못했어요" description="날짜 범위를 넓히거나 조건을 바꿔 다시 추천받아 보세요."/>}
      {response.candidates.map((candidate,index) => <Entry index={index} key={candidate.candidateId}>
        <Card style={{ padding: 16 }}>
          <Match candidate={candidate} rank={index+1}/>
          <Touch accessibilityState={{ expanded: expanded === candidate.candidateId }}
            onPress={() => setExpanded(current => current === candidate.candidateId ? undefined : candidate.candidateId)}>
            <Row style={{ justifyContent: 'space-between', minHeight: 44 }}>
              <T size={14} bold>참석 가능 {candidate.availableMemberIds.length}명 · 조건 상세</T>
              {expanded === candidate.candidateId ? <ChevronUp color={c.muted} size={18}/> : <ChevronDown color={c.muted} size={18}/>}
            </Row>
          </Touch>
          {expanded === candidate.candidateId && <Entry style={{ gap: 8 }}>
            {group.group && <>
                <T size={13}>참석 가능 · {names(candidate.availableMemberIds)}</T>
                <T size={13} muted>참석 어려움 · {names(candidate.unavailableMemberIds)}</T>
            </>}
            <T size={13}>조건 충족 · {candidate.conditionsMet.join(' · ') || '없음'}</T>
            {!!candidate.conflicts.length && <T size={13} muted>{candidate.conflicts.join(' · ')}</T>}
          </Entry>}
          <Button variant={index ? 'outline' : 'default'} onPress={() => router.push({ pathname: '/recommend-detail/[id]', params: { id, candidateId: candidate.candidateId } })}>추천 장소 상세</Button>
        </Card>
      </Entry>)}
    </>}
  </Screen>;
}
