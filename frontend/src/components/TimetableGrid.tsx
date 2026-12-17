import React from 'react';
import { View } from 'react-native';
import { DAYS, PERIODS, Day, SlotKey } from '../domain/model';
import { useTheme } from '../theme/theme';
import { Entry, Row, T, Touch } from './ui';

interface Tile { label: string; selected?: boolean; background: string; textColor: string; description: string }

export function TimetableGrid({ cell, onPress, disabled }: {
  cell: (key: SlotKey) => Tile; onPress: (key: SlotKey) => void; disabled?: boolean;
}) {
  const { colors: c } = useTheme();
  return <View style={{ gap: 5 }}>
    <Row style={{ gap: 5, paddingBottom: 6 }}><View style={{ width: 42 }}/>
      {DAYS.map(day => <T key={day} size={14} bold style={{ flex: 1, textAlign: 'center' }}>{day}</T>)}
    </Row>
    {PERIODS.map((time, period) => <Entry key={time} index={period}>
      <Row style={{ gap: 5 }}>
        <View style={{ width: 42, gap: 2 }}>
          <T size={12} bold>{time.slice(0,5)}</T><T size={11} muted>{period + 1}교시</T>
        </View>
        {DAYS.map((day, index) => {
          const key: SlotKey = `${index as Day}-${period}`;
          const value = cell(key);
          return <Touch key={key} disabled={disabled} accessibilityState={{ selected: value.selected, disabled }}
            accessibilityLabel={`${day}요일 ${period + 1}교시 ${time} ${value.description}`}
            onPress={() => onPress(key)} style={{ flex: 1, minHeight: 48, paddingVertical: 6, backgroundColor: value.background,
              borderRadius: 12, borderWidth: 2, borderColor: value.selected ? c.foreground : 'transparent',
              justifyContent: 'center', alignItems: 'center' }}>
            <T size={13} adjustsFontSizeToFit numberOfLines={1} bold color={value.textColor}>{value.label}</T>
          </Touch>;
        })}
      </Row>
    </Entry>)}
    <T size={12} muted>{PERIODS[PERIODS.length-1]!.slice(6)}</T>
  </View>;
}
