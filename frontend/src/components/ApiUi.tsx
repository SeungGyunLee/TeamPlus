import React from 'react';
import { ScrollView, View } from 'react-native';
import { api, usesTestAi } from '../data/api';
import { kstDateAt } from '../domain/apiDates';
import { useTheme } from '../theme/theme';
import { Row, Touch, Badge, Button, Card, Loading, T } from './ui';

export function DataSource() {
  if (api && !usesTestAi) return null;
  return <Badge tone={api ? 'primary' : 'muted'}>{api ? '로컬 서버 · AI 테스트 응답' : '기기 내 시연 데이터'}</Badge>;
}

export function RequestFeedback({ loading, error, retry }: { loading?: boolean; error?: string; retry?: () => void }) {
  if (loading) return <Loading/>;
  if (!error) return null;
  return <Card><T accessibilityRole="alert">{error}</T>{retry && <Button variant="outline" onPress={retry}>다시 시도</Button>}</Card>;
}

export function DateChoices({ label, value, onChange, minimum }: { label: string; value: string; onChange: (value: string) => void; minimum?: string }) {
  const dates = Array.from({ length: 7 }, (_, index) => kstDateAt(index)).filter(date => !minimum || date >= minimum);
  const { colors: c } = useTheme();
  return <View style={{ gap: 8 }}>
    <Row style={{ justifyContent: 'space-between' }}><T bold>{label}</T><T size={13} muted>{value}</T></Row>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {dates.map(date => {
        const selected = date === value;
        return <Touch key={date} accessibilityLabel={label + ' ' + date} accessibilityState={{ selected }} onPress={() => onChange(date)}
          style={{ backgroundColor: selected ? c.primary : c.surface, minWidth: 46, alignItems: 'center', padding: 8, gap: 2, borderRadius: 14 }}>
          <T size={12} color={selected ? c.onPrimary : c.muted}>{'일월화수목금토'[new Date(date + 'T00:00:00Z').getUTCDay()]}</T>
          <T bold size={17} color={selected ? c.onPrimary : c.foreground}>{Number(date.slice(8))}</T>
        </Touch>;
      })}
    </ScrollView>
  </View>;
}
