import { Interior } from '../../src/components/CampusArt';
import { Users, MapPin } from 'lucide-react-native';
import React, { useCallback } from 'react';
import { Alert, Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, Empty, Row, Screen, Parallax, T } from '../../src/components/ui';
import { api } from '../../src/data/api';
import { RequestFeedback } from '../../src/components/ApiUi';
import { LibraryLink } from '../../src/components/LibraryLink';
import { RoomAvailability } from '../../src/components/RoomAvailability';
import { useResource } from '../../src/state/apiHooks';
import { useApp } from '../../src/state/AppProvider';
import { useTheme } from '../../src/theme/theme';
export default function PlaceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { repository } = useApp(); const { colors: c } = useTheme();
  const { value: place, loading, error, reload } = useResource(useCallback(signal =>
    api ? api.place(id, signal) : repository.places().then(places => places.find(value => value.id === id)), [id, repository]));
  if (loading || error) return <Screen back title="공간 정보"><RequestFeedback loading={loading} error={error} retry={reload}/></Screen>;
  if (!place) return <Screen back title="공간 정보"><Empty title="공간을 찾을 수 없어요" description="장소 목록에서 다시 선택해 주세요."/></Screen>;
  if (place.category === '카페') {
    const query = encodeURIComponent(place.name);
    return <Screen back title="카페 정보">
      <Card>
        <T bold size={24}>{place.name}</T>
        <Row><MapPin size={19} color={c.primary}/><T style={{ flex: 1 }}>{place.location}</T></Row>
        <Row>{place.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</Row>
        {!!place.description && <T>{place.description}</T>}
        <Button onPress={() => Linking.openURL('https://map.naver.com/p/search/' + query).catch(() => Alert.alert('지도를 열 수 없어요', place.location))}>네이버 지도에서 보기</Button>
      </Card>
      <T muted size={14}>{place.note}</T>
    </Screen>;
  }
  return <Screen back title={place.name}>
    <View style={{ borderRadius: 24, overflow: 'hidden', aspectRatio: 1.8 }}>
      <Parallax><Interior place={place}/></Parallax>
    </View>
    <View style={{ gap: 12 }}>
      <Row><MapPin size={19} color={c.primary}/><T style={{ flex: 1 }}>{place.location}</T></Row>
      {!!place.capacity && <Row><Users size={19} color={c.primary}/><T>최대 {place.capacity}명</T></Row>}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{place.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</Row>
    </View>
    <T size={16} style={{ lineHeight: 26 }}>{place.description}</T>
    <Card style={{ backgroundColor: c.warningBg, padding: 16, gap: 6 }}>
      <T size={13} bold color={c.warning}>이용 안내</T><T size={13} color={c.warning}>{place.note}</T>
    </Card>
    {place.reservable ? api ? <>
      <RoomAvailability placeId={place.id}/>
      <LibraryLink/>
      <Button variant="outline" onPress={() => router.push({ pathname: '/calendar', params: { reservation: '1', placeId: place.id } })}>확정한 집현전 예약 기록</Button>
    </> : <Button onPress={() => router.push('/booking')}>집현전 가상 예약하기</Button> : <Button variant="outline" onPress={() => router.push('/places')}>다른 공간 둘러보기</Button>}
  </Screen>;
}
