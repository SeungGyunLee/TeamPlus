import Animated, { ZoomIn } from 'react-native-reanimated';
import { CalendarCheck2 } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import React, { useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { openBrowserAsync } from 'expo-web-browser';
import { ApiError, api, apiUrl, errorMessage } from '../data/api';
import type { GoogleCalendarEvent, GoogleCalendarRequest, GoogleCalendarResult } from '../data/api';
import { useAuth } from '../state/AuthProvider';
import { useTask } from '../state/apiHooks';
import { RequestFeedback } from './ApiUi';
import { Button, Card, Row, T } from './ui';

export function GoogleCalendarSave({ event }: { event: GoogleCalendarEvent }) {
  const { session } = useAuth();
  if (!session) return null;
  const key = 'kwmeet.calendar.v1.' + JSON.stringify([apiUrl, session.user.id, event.kind, event.location, event.start, event.end]);
  return <SaveAction key={key} storageKey={key} event={event}/>;
}

function SaveAction({ storageKey, event }: { storageKey: string; event: GoogleCalendarEvent }) {
  const { colors: c } = useTheme();
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState<GoogleCalendarRequest>();
  const [result, setResult] = useState<GoogleCalendarResult>();
  const [statusError, setStatusError] = useState('');
  const task = useTask();
  const waiting = !!attempt && (!result || result.status === 'pending' || result.status === 'processing');

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then(raw => {
      if (!active || !raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved?.id === 'string' && typeof saved.authorizationUrl === 'string') setAttempt(saved);
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [storageKey]);

  useEffect(() => {
    if (!attempt || !waiting || !api) return;
    const service = api;
    const controller = new AbortController();
    let reading = false;
    async function refresh(id: string) {
      if (reading || AppState.currentState === 'background') return;
      reading = true;
      try {
        const next = await service.googleCalendarSaveStatus(id, controller.signal);
        if (controller.signal.aborted) return;
        setResult(next);
        setStatusError('');
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 404) {
          setResult({ status: 'expired', eventUrl: null, message: '저장 요청이 만료됐어요. 다시 시도해 주세요.' });
          setStatusError('');
        } else setStatusError(errorMessage(error));
      } finally {
        reading = false;
      }
    }
    const check = () => { void refresh(attempt.id); };
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    const timer = setInterval(check, 2500);
    check();
    return () => {
      controller.abort();
      clearInterval(timer);
      subscription.remove();
    };
  }, [attempt, waiting]);

  async function openAuthorization(request: GoogleCalendarRequest) {
    const expected = apiUrl?.replace(/\/+$/, '') + '/api/calendar/google/authorize/' + request.id;
    const allowed = /^(https:\/\/|http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/)/;
    if (!/^[\w-]+$/.test(request.id) || request.authorizationUrl !== expected || !allowed.test(expected)) {
      throw new Error('Google 캘린더 연결 주소를 확인할 수 없어요.');
    }
    if (Platform.OS === 'android') await openBrowserAsync(expected);
    else await Linking.openURL(expected);
  }

  async function start() {
    if (!api) return;
    const request = await api.beginGoogleCalendarSave(event);
    await AsyncStorage.setItem(storageKey, JSON.stringify(request)).catch(() => {});
    setResult(undefined);
    setStatusError('');
    setAttempt(request);
    if (Platform.OS !== 'web') await openAuthorization(request);
  }

  return <Card>
    <RequestFeedback loading={task.busy} error={task.error || statusError}/>
    {result?.status === 'saved' ? <Row>
      <Animated.View entering={ZoomIn.springify().damping(17)}><CalendarCheck2 color={c.success} size={28}/></Animated.View>
      <T bold accessibilityLiveRegion="polite" color={c.success} style={{ flex: 1 }}>{result.message}</T>
    </Row> : result?.message && <T>{result.message}</T>}
    {waiting && !result?.message && <T muted>Google에서 계정을 선택하고 권한을 허용한 뒤 앱으로 돌아와 주세요.</T>}
    {ready && !waiting && result?.status !== 'saved' && <Button disabled={task.busy} onPress={() => void task.run(start)}>
      {result ? 'Google 캘린더 저장 다시 시도' : 'Google 캘린더에 저장'}
    </Button>}
    {attempt && waiting && result?.status !== 'processing' &&
      <Button variant="outline" disabled={task.busy} onPress={() => void task.run(() => openAuthorization(attempt))}>Google 계정 연결 열기</Button>}
    {result?.status === 'saved' && result.eventUrl && <Button variant="outline" disabled={task.busy}
      onPress={() => void task.run(() => Linking.openURL(result.eventUrl!))}>저장한 Google 일정 보기</Button>}
  </Card>;
}
