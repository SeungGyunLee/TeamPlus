import { Brand, Avatar } from '../../src/components/People';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Check, Monitor, Moon, Sun } from 'lucide-react-native';
import { Button, Card, Field, Row, Screen, Section, T } from '../../src/components/ui';
import { useApp } from '../../src/state/AppProvider';
import { useTheme } from '../../src/theme/theme';
import { api } from '../../src/data/api';
import { DataSource, RequestFeedback } from '../../src/components/ApiUi';
import { useAuth } from '../../src/state/AuthProvider';
import { useTask } from '../../src/state/apiHooks';
import { ThemeMode } from '../../src/domain/model';
const OPTIONS = [{ value: 'light', label: '라이트 모드', description: '따뜻한 아이보리와 버건디', Icon: Sun }, { value: 'dark', label: '다크 모드', description: '차분한 차콜과 부드러운 대비', Icon: Moon }, { value: 'system', label: '기기 설정에 따름', description: '시스템 테마를 자동으로 반영', Icon: Monitor }] as const;
export default function Settings() {
  const { data, update } = useApp(); const { colors: c } = useTheme();
  const auth = useAuth();
  const task = useTask();
  const [nickname, setNickname] = useState(auth.session?.user.nickname ?? '');
  return <Screen title="설정">
    {api && auth.session && <><Section title="내 계정"/><Card>
      <Row><Avatar name={auth.session.user.nickname} size={48}/>
        <View style={{ flex: 1 }}><T bold size={18}>{auth.session.user.nickname}</T><T muted size={13}>{auth.session.user.email}</T></View>
      </Row>
      <Field value={nickname} onChangeText={setNickname} maxLength={30} editable={!task.busy} accessibilityLabel="내 닉네임" placeholder="닉네임"/>
      <Button variant="outline" disabled={task.busy || !nickname.trim()} onPress={() => void task.run(() => auth.updateNickname(nickname.trim()))}>닉네임 저장</Button>
      <RequestFeedback loading={task.busy} error={task.error}/><Button variant="ghost" disabled={task.busy} onPress={() => void task.run(auth.logout)}>로그아웃</Button>
    </Card></>}
    <Section title="화면 테마"/>
    <View style={{ gap: 10 }}>{OPTIONS.map(({ value, label, description, Icon }) => <Button key={value} variant="outline" style={data?.theme === value ? { backgroundColor: c.soft, borderColor: c.primary } : { borderColor: c.surface }} accessibilityRole="radio" accessibilityState={{ checked: data?.theme === value }} accessibilityLabel={label} onPress={() => update(d => ({ ...d, theme: value as ThemeMode }))}><Row style={{ flex: 1 }}><Icon size={22} color={c.primary}/><View style={{ flex: 1, gap: 3 }}><T bold>{label}</T><T size={12} muted>{description}</T></View>{data?.theme === value && <Check size={20} color={c.primary}/>}</Row></Button>)}</View>
    <Section title="KW Meet 안내"/><Card><Brand/><T size={13} muted>광운대학교 학생들의 모임 일정 조율을 위한 독립 시연 앱입니다. 대학의 공식 서비스가 아닙니다.</T><DataSource/><T size={13} muted>{api ? '모임과 시간표는 TeamPlus 서버에 저장됩니다. 집현전 예약은 중앙도서관 앱에서 진행합니다.' : '모임·시간표·가상 예약은 이 기기에 저장됩니다. 장소 추천과 과제 분석은 서버 연결 후 이용할 수 있어요.'}</T><T size={13} muted>앱 데이터를 삭제하거나 앱을 제거하면 저장된 내용이 사라질 수 있습니다.</T></Card>
    <Section title="오픈소스 및 디자인"/><Card><T bold>Pretendard · SIL OFL 1.1</T><T size={12} muted>Copyright © 2021 Kil Hyung-jin. 원본 폰트와 라이선스를 함께 배포합니다.</T><T bold>React Native Reusables · MIT</T><T size={12} muted>공통 버튼을 앱 토큰에 맞게 수정해 사용했습니다. React / React Native / Expo / NativeWind / Reanimated 및 AsyncStorage의 오픈소스 라이선스를 준수합니다.</T><T size={12} muted>Lucide 아이콘 · ISC. 전체 라이브러리와 라이선스 원문은 프로젝트의 THIRD_PARTY_NOTICES.md 및 licenses 폴더에 있습니다.</T><T size={12} muted>공식 대학 심볼을 사용하지 않았으며, 버건디 색상은 KW Meet 자체 디자인 팔레트입니다.</T></Card>
  </Screen>;
}
