import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../src/theme/theme';
import { People } from '../../src/components/People';
import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../src/data/api';
import type { Conditions, ConditionsResponse } from '../../src/data/api';
import { DataSource, DateChoices, RequestFeedback } from '../../src/components/ApiUi';
import { Button, Card, Chip, Empty, Field, Row, Screen, T, Touch } from '../../src/components/ui';
import { kstDateAt, recommendationRangeError } from '../../src/domain/apiDates';
import { useGroup, useTask } from '../../src/state/apiHooks';
import { joinedMembers } from '../../src/domain/auth';
import { useRecommendation } from '../../src/state/RecommendationProvider';

const sample = '3명 모두 참석할 수 있고 콘센트가 있는 조용한 장소 추천해 줘.';

export default function Recommend() {
  const { colors: c } = useTheme();
  const { id, slot, dateFrom, dateTo, assignmentTitle, stageName, purpose, preparation } = useLocalSearchParams<{
    id: string; slot?: string; dateFrom?: string; dateTo?: string; assignmentTitle?: string; stageName?: string; purpose?: string; preparation?: string;
  }>();
  const group = useGroup(id);
  const { setResult } = useRecommendation();
  const task = useTask();
  const [text, setText] = useState(slot ? slot + ' 사이에 모일 수 있는 장소' : '');
  const [history, setHistory] = useState('');
  const [answer, setAnswer] = useState('');
  const [question, setQuestion] = useState<ConditionsResponse>();
  const [conditions, setConditions] = useState<Conditions>();
  const [from, setFrom] = useState(dateFrom ?? kstDateAt());
  const [to, setTo] = useState(dateTo ?? kstDateAt(6));
  const rangeError = recommendationRangeError(from, to);
  const followup = question ? history + '\n추가 질문: ' + (question.question ?? '') + '\n답변: ' + answer.trim() : text.trim();
  const inputError = followup.length > 500 ? '조건과 추가 답변을 합쳐 500자 이내로 줄여 주세요.' : '';
  const canSubmit = !!text.trim() && (!question || !!answer.trim()) && !rangeError && !inputError && !task.busy;

  function resetInterpretation() {
    setHistory('');
    setQuestion(undefined);
    setAnswer('');
    setConditions(undefined);
  }

  function submit() {
    const server = api;
    if (!server || !canSubmit) return;
    void task.run(async () => {
      let resolved = conditions;
      if (!resolved) {
        const parsed = await server.conditions(id, followup);
        if (parsed.type === 'question') {
          setHistory(followup);
          setQuestion(parsed);
          setAnswer('');
          return;
        }
        resolved = parsed.conditions;
        setConditions(resolved);
        setQuestion(undefined);
      }
      const response = await server.recommendations(id, resolved, from, to);
      setResult({ groupId: id, from, to, response,
        requestedSlot: slot && text.includes(slot) ? slot : undefined,
        context: stageName ? { assignmentTitle: assignmentTitle || '제목 없는 과제', stageName, purpose: purpose ?? '', preparation: preparation ?? '' } : undefined });
      router.push({ pathname: '/recommend-results/[id]', params: { id } });
    });
  }

  return <Screen back title="AI 장소 추천">
    <DataSource/>
    {!api ? <Empty title="서버 연결이 필요해요" description="TeamPlus 서버 주소를 설정한 후 이용할 수 있어요."/>
      : group.loading || group.error ? <RequestFeedback loading={group.loading} error={group.error} retry={group.reload}/>
      : !group.group ? <Empty title="모임을 찾을 수 없어요" description="홈에서 모임을 선택해 주세요."/>
      : <>
        <Row><People members={joinedMembers(group.group)} limit={3} ring={c.background}/>
          <T muted style={{ flex: 1 }}>{group.group.name} · {joinedMembers(group.group).length}명</T>
        </Row>
        {stageName && <T size={13}>회의 단계 · {stageName}</T>}
        <Card style={{ backgroundColor: c.soft, gap: 12, padding: 16, shadowColor: c.primary, shadowOpacity: 0.12, shadowRadius: 20 }}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Row style={{ gap: 6 }}><Sparkles size={20} color={c.primary}/><T bold size={17} color={c.primary}>어디서 모일까요?</T></Row>
            <Touch hitSlop={8} disabled={task.busy} onPress={() => { setText(sample); resetInterpretation(); }}>
              <T color={c.primary} size={13}>예시로 입력</T>
            </Touch>
          </Row>
          <Field multiline maxLength={500} editable={!task.busy} accessibilityLabel="추천 조건" placeholder={sample} value={text}
            onChangeText={value => { setText(value); resetInterpretation(); }}
            style={{ minHeight: 126, fontSize: 18, lineHeight: 27, padding: 16, backgroundColor: c.surface, textAlignVertical: 'top' }}/>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {['조용한 곳','콘센트','노트북 공간','전원 참석'].map(label =>
              <Chip key={label} label={label} onPress={() => {
                if (task.busy || text.includes(label)) return;
                const next = (text + ' ' + label).trim();
                if (next.length <= 500) { setText(next); resetInterpretation(); }
              }}/>)}
          </Row>
        </Card>
        <View pointerEvents={task.busy ? 'none' : 'auto'} style={{ gap: 14 }}>
          <DateChoices label="시작일" value={from} onChange={value => { setFrom(value); if (to < value) setTo(value); }}/>
          <DateChoices label="종료일" value={to} minimum={from} onChange={setTo}/>
        </View>
        {(rangeError || inputError) && <T accessibilityRole="alert" muted>{rangeError || inputError}</T>}
        {question && <Card><T bold>{question.question || '추천에 필요한 조건을 조금 더 알려 주세요.'}</T>
          <Field value={answer} onChangeText={setAnswer} editable={!task.busy} maxLength={500} placeholder="추가 답변" accessibilityLabel="추가 답변"/>
          <Button variant="ghost" disabled={task.busy} onPress={resetInterpretation}>처음 조건으로 돌아가기</Button>
        </Card>}
        <RequestFeedback loading={task.busy} error={task.error}/>
        {task.busy && <T muted>{conditions ? '시간표와 장소 조건을 비교하고 있어요.' : '입력한 조건을 분석하고 있어요.'}</T>}
        <Button disabled={!canSubmit} onPress={submit}>{task.error ? '다시 시도' : question ? '추가 답변 보내기' : '장소 추천받기'}</Button>
      </>}
  </Screen>;
}
