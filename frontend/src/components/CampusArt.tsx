import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Place } from '../domain/model';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/theme';

export function Mark() {
  const { colors: c } = useTheme();
  return <Svg width={34} height={34} viewBox="0 0 36 36">
    <Path fill={c.primary} d="M1 6Q1 3 4 3H11V16L21 4Q22 3 25 3H35L22 18L35 33H24Q22 33 21 32L11 20V33H4Q1 33 1 30Z"/>
    <Path fill={c.background} d="M12 18L17 12L22 18L17 24Z"/>
  </Svg>;
}

// Illustrations inspired by Kwangwoon University, not room-specific photographs.
const winter = {
  campus: require('../../assets/campus/kw-80-winter.jpg'),
  study: require('../../assets/campus/jiphyeon-winter.jpg'),
  reading: require('../../assets/campus/library-winter.jpg'),
  cafe: require('../../assets/campus/cafe-winter.jpg'),
};

export function CampusArt() {
  const { isDark } = useTheme();
  return <View style={StyleSheet.absoluteFill} accessible={false}>
    <Image source={winter.campus} style={styles.art} resizeMode="cover" fadeDuration={0}/>
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="snowShade" x1="0%" x2="100%" y1="0%" y2="0%">
          <Stop offset="0" stopColor="#111B36" stopOpacity="0.95"/>
          <Stop offset="0.32" stopColor="#17203B" stopOpacity="0.84"/>
          <Stop offset="0.55" stopColor="#1A2643" stopOpacity="0.48"/>
          <Stop offset="0.8" stopColor="#162242" stopOpacity={isDark ? 0.18 : 0.02}/>
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#snowShade)"/>
    </Svg>
  </View>;
}

type InteriorProps = {
  place?: Pick<Place, 'category' | 'reservable'>;
  variant?: number;
};

export function Interior({ place, variant = 0 }: InteriorProps) {
  const source = place?.category === '카페' ? winter.cafe
    : place && !place.reservable ? winter.reading : winter.study;
  const focus = variant % 3;
  return <Image source={source} accessible={false} resizeMode="cover" fadeDuration={0}
    style={[styles.art, focus === 1 && styles.screen, focus === 2 && styles.table]}/>;
}

const styles = StyleSheet.create({
  art: { width: '100%', height: '100%' },
  screen: { width: '124%', height: '124%', left: '-24%', top: '-5%' },
  table: { width: '128%', height: '128%', left: '-4%', top: '-28%' },
});
