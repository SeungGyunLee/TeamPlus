import { Interior } from '../../src/components/CampusArt';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { matchesPlace } from '../../src/data/cafes';
import { Coffee, MapPin, Search, ChevronRight } from 'lucide-react-native';
import { Badge, Entry, Touch, Segments, Empty, Field, Row, Screen, T } from '../../src/components/ui';
import { api, liveRooms } from '../../src/data/api';
import { RequestFeedback } from '../../src/components/ApiUi';
import { useResource } from '../../src/state/apiHooks';
import { useApp } from '../../src/state/AppProvider';
import { useTheme } from '../../src/theme/theme';
export default function Places() {
  const { repository } = useApp(); const { colors: c } = useTheme();
  const { value: places, loading, error, reload } = useResource(useCallback(signal => api ? api.places(signal) : repository.places(), [repository]));
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const filtered = places?.filter(p => (category === '전체' || p.category === category) && matchesPlace(p, query));
  const categories = ['전체', '교내', '카페'];
  return <Screen title="캠퍼스 공간">
    <Row style={{ backgroundColor: c.surface, paddingHorizontal: 16, borderRadius: 18, gap: 8 }}>
      <Search color={c.muted} size={20}/>
      <Field accessibilityLabel="장소 검색" placeholder="공간 이름, 주소, 특징 검색" value={query} onChangeText={setQuery}
        style={{ flex: 1, backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0 }}/>
    </Row>
    <Segments labels={categories} index={categories.indexOf(category)} onChange={i => setCategory(categories[i]!)}/>
    {error || loading ? <RequestFeedback loading={loading} error={error} retry={reload}/> :
      !filtered?.length ? <Empty title="일치하는 공간이 없어요" description="검색어나 분류를 바꿔 다시 찾아보세요."/> :
      filtered.map((place, index) => <Entry key={place.id} index={index}>
        <Touch accessibilityLabel={place.name + ' 상세 보기'} style={{ gap: 12, paddingBottom: 8 }}
          onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}>
          {place.category === '카페' ? <Row style={{ gap: 14, paddingVertical: 10 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Coffee size={23} color={c.primary}/></View>
            <View style={{ flex: 1, gap: 5 }}>
              <T size={17} bold>{place.name}</T>
              <T size={13} muted>{place.location}</T>
              <T size={13} color={c.primary}>{place.tags.join(' · ')}</T>
            </View>
            <ChevronRight color={c.muted} size={18}/>
          </Row> : <>
          <View style={{ borderRadius: 22, aspectRatio: 2.18, overflow: 'hidden' }}>
            <Interior place={place}/>
            <View style={{ position: 'absolute', top: 14, left: 14, backgroundColor: c.surface, borderRadius: 24, paddingHorizontal: 12, paddingVertical: 6 }}>
              <T size={12} bold>{place.category}{place.capacity ? ' · 최대 ' + place.capacity + '명' : ''}</T>
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <Row><T style={{ flex: 1 }} size={21} bold>{place.name}</T>
              {place.reservable && <T size={13} color={c.primary} bold>{liveRooms ? '실시간 현황' : api ? '호실 정보' : '가상 예약 가능'}</T>}
              <ChevronRight color={c.primary} size={18}/>
            </Row>
            <Row style={{ gap: 6 }}><MapPin color={c.muted} size={15}/><T muted size={14} style={{ flex: 1 }}>{place.location}</T></Row>
          </View>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>{place.tags.map(tag => <Badge tone="muted" key={tag}>{tag}</Badge>)}</Row>
          </>}
        </Touch>
      </Entry>)}
    <T size={12} muted>집현전 예약은 중앙도서관 앱에서 진행해 주세요. 카페 영업시간은 방문 전 확인해 주세요.</T>
  </Screen>;
}
