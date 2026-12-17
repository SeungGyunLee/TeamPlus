import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme/theme';
import { Row, T } from './ui';
import { Mark } from './CampusArt';

const tones = [
  ['#F8D1BE', '#783D27'], ['#BFD9CD', '#23513D'], ['#E0D9F2', '#48386D'],
  ['#F6E1AB', '#62451D'], ['#F3C7CF', '#742C41'], ['#CEDFED', '#2A475F'],
] as const;

export function Avatar({ name, size = 36, index, ring }: { name: string; size?: number; index?: number; ring?: string }) {
  const value = name.trim();
  const [fill, ink] = tones[(index ?? (value.codePointAt(0) ?? 0)) % tones.length]!;
  return <View style={{ width: size, height: size, borderRadius: size/2, backgroundColor: fill,
    borderWidth: ring ? 2 : 0, borderColor: ring, alignItems: 'center', justifyContent: 'center' }}>
    <T bold color={ink} size={Math.round(size * 0.4)} numberOfLines={1} maxFontSizeMultiplier={1.2}>
      {value.startsWith('+') ? value : Array.from(value)[0]?.toUpperCase() || '?'}
    </T>
  </View>;
}

export function People({ members, ring, limit = 4 }: { members: { id: string; name: string }[]; ring?: string; limit?: number }) {
  const { colors: c } = useTheme();
  const visible = members.slice(0, limit);
  return <Row style={{ gap: 0 }} accessibilityLabel={members.map(m => m.name).join(', ')}>
    {visible.map((member, index) => <View key={member.id} style={{ marginLeft: index ? -7 : 0 }}>
      <Avatar size={31} name={member.name} index={index} ring={ring ?? c.surface}/>
    </View>)}
    {members.length > limit && <View style={{ marginLeft: -6 }}>
      <Avatar size={31} name={'+' + (members.length-limit)} index={5} ring={ring ?? c.surface}/>
    </View>}
  </Row>;
}

export function Brand() {
  return <Row style={{ gap: 8 }}><Mark/><T bold size={25} style={{ letterSpacing: -1.2 }}>KW Meet</T></Row>;
}
