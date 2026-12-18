import { View } from 'react-native';
import { Brand } from '../src/components/People';
import { CampusArt } from '../src/components/CampusArt';
import { radius, useTheme } from '../src/theme/theme';
import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { api, liveRooms } from '../src/data/api';
import { emailError, passwordError } from '../src/domain/auth';
import { useAuth } from '../src/state/AuthProvider';
import { useTask } from '../src/state/apiHooks';
import { Parallax, Button, Card, Field, Screen, T } from '../src/components/ui';
import { DataSource, RequestFeedback } from '../src/components/ApiUi';

export default function Login() {
  const { colors: c } = useTheme();
  const auth = useAuth();
  const task = useTask();
  const [step, setStep] = useState<'email' | 'login' | 'signup' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [nickname, setNickname] = useState('');
  const [code, setCode] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const [inputError, setInputError] = useState('');
  const normalizedEmail = email.trim().toLowerCase();
  function changeStep(next: typeof step) {
    task.clearError(); setInputError(''); setPassword(''); setConfirmation(''); setCode(''); setResetMessage(''); setStep(next);
  }
  function submit() {
    if (!api) return;
    const invalid = emailError(email) || (step !== 'email' ? passwordError(password, step === 'login' ? undefined : confirmation) : null)
      || (step === 'signup' && (!nickname.trim() || nickname.trim().length > 30) ? '닉네임을 1~30자로 입력해 주세요.' : null)
      || (step === 'reset' && !/^\d{6}$/.test(code) ? '인증 코드 6자리를 입력해 주세요.' : null);
    setInputError(invalid ?? '');
    if (invalid) return;
    const server = api;
    void task.run(async () => {
      if (step === 'email') {
        const result = await server.checkEmail(normalizedEmail);
        changeStep(result.exists ? 'login' : 'signup');
      } else if (step === 'login') await auth.authenticate(() => server.login(normalizedEmail, password));
      else if (step === 'signup') await auth.authenticate(() => server.signup(normalizedEmail, password, confirmation, nickname.trim()));
      else await auth.authenticate(() => server.confirmPasswordReset(normalizedEmail, code, password, confirmation));
    });
  }
  return <Screen title="KW Meet" header={<Brand/>}>
    {step === 'email' ? <View style={{ borderRadius: radius.hero, overflow: 'hidden', backgroundColor: c.hero, padding: 24, minHeight: 224, justifyContent: 'center', gap: 16 }}>
      <Parallax><CampusArt/></Parallax>
      <T size={28} color={c.heroInk} bold>함께할 시간과{'\n'}장소를 찾아요</T>
      <T color={c.heroInk} size={14}>팀원들의 공강부터{'\n'}캠퍼스 모임 공간까지</T>
    </View> : <T bold size={26}>{step === 'signup' ? '처음 만나 반가워요' : step === 'reset' ? '비밀번호 찾기' : '다시 만나 반가워요'}</T>}
    {auth.notice && <Card><T accessibilityRole="alert">{auth.notice}</T><Button size="sm" variant="ghost" onPress={() => void auth.clearLocal()}>이 기기 로그인 정보 다시 지우기</Button></Card>}
    <Card>
      <T bold>이메일</T><Field value={email} onChangeText={setEmail} editable={step === 'email' && !task.busy} maxLength={254}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" accessibilityLabel="이메일" placeholder="이메일 주소"/>
      {step !== 'email' && <>
        <T bold>{step === 'reset' ? '새 비밀번호' : '비밀번호'}</T><Field value={password} onChangeText={setPassword} editable={!task.busy} secureTextEntry maxLength={128}
          autoCapitalize="none" autoCorrect={false} autoComplete={step === 'login' ? 'current-password' : 'new-password'} accessibilityLabel={step === 'reset' ? '새 비밀번호' : '비밀번호'} placeholder="8자 이상"/>
      </>}
      {(step === 'signup' || step === 'reset') && <><T bold>비밀번호 확인</T><Field value={confirmation} onChangeText={setConfirmation} editable={!task.busy} secureTextEntry maxLength={128} autoCapitalize="none" autoCorrect={false} accessibilityLabel="비밀번호 확인" placeholder="비밀번호를 한 번 더 입력해 주세요"/></>}
      {step === 'signup' && <><T bold>닉네임</T><Field value={nickname} onChangeText={setNickname} editable={!task.busy} maxLength={30} accessibilityLabel="닉네임" placeholder="모임에서 사용할 이름"/></>}
      {step === 'reset' && <>
        <T bold>이메일 인증 코드</T><Field value={code} onChangeText={setCode} editable={!task.busy} maxLength={6} keyboardType="number-pad" autoComplete="one-time-code" accessibilityLabel="인증 코드" placeholder="6자리 숫자"/>
        <Button variant="outline" disabled={task.busy || cooldown > 0} onPress={() => {
          if (emailError(email)) { setInputError(emailError(email)!); return; }
          void task.run(async () => { const result = await api!.requestPasswordReset(normalizedEmail); setResetMessage(result.message); setCooldown(60); });
        }}>{cooldown ? `다시 받기 · ${cooldown}초 후` : '인증 코드 받기'}</Button>
        {resetMessage && <T accessibilityLiveRegion="polite">{resetMessage}</T>}
        <T size={12} muted>코드는 10분 동안 유효합니다. 메일이 오지 않으면 서비스 담당자에게 문의해 주세요.</T>
      </>}
      {inputError && <T accessibilityRole="alert">{inputError}</T>}
      <RequestFeedback loading={task.busy} error={task.error}/>
      <Button disabled={task.busy} onPress={submit}>{step === 'email' ? '이메일로 계속' : step === 'signup' ? '가입하고 시작하기' : step === 'reset' ? '비밀번호 바꾸고 로그인' : '로그인'}</Button>
      {step === 'login' && <Button variant="ghost" disabled={task.busy} onPress={() => changeStep('reset')}>비밀번호를 잊으셨나요?</Button>}
      {step !== 'email' && <Button variant="ghost" disabled={task.busy} onPress={() => changeStep('email')}>다른 이메일 사용</Button>}
    </Card>
    {liveRooms && step === 'email' && <Button variant="outline" onPress={() => router.push('/booking')}>집현전 실시간 현황</Button>}
    <DataSource/>
    <T size={12} muted>{Platform.OS === 'web' ? '브라우저 미리보기의 로그인은 창을 새로 열면 다시 입력합니다.' : '로그인 정보는 이 기기의 보안 저장소에 보관됩니다.'}</T>
  </Screen>;
}
