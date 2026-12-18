import type { Place } from '../domain/model';

// Branch and address references are listed in docs/cafes.md.
const branches = [
  ['compose-80', '컴포즈커피 광운대80주년기념관점', '광운로 20', '80주년기념관 지하 1층'],
  ['ediya-kw', '이디야커피 광운대점', '광운로 29', '광운로 · 1층'],
  ['mega-kw', '메가MGC커피 광운대점', '광운로7길 2', '광운로7길 · 1층'],
  ['paik-kw', '빽다방 광운대점', '광운로 43', '광운로 · 1층'],
  ['ten-back', '텐퍼센트커피 광운대후문점', '석계로13길 25-1', '광운대 후문'],
  ['mega-station', '메가MGC커피 광운대역점', '석계로 103', '광운대역'],
] as const;

export const cafes: Place[] = branches.map(([id, name, street, area]) => ({
  id: 'cafe-' + id, name, category: '카페', location: '서울 노원구 ' + street,
  tags: [area], reservable: false,
  description: name.startsWith('메가') ? '광운대점과 광운대역점은 다른 매장이에요. 모임 전에 지점명과 주소를 확인해 주세요.' : '',
  note: '영업시간과 휴무일은 방문 전 지도에서 확인해 주세요. 실시간 좌석 정보는 제공하지 않아요.',
}));

export function placeInfo(place: Place): Place {
  if (place.id === 'reading') return { ...place, capacity: undefined, tags: ['라운지'],
    note: '실시간 좌석 정보는 제공하지 않아요. 시설과 이용 조건은 도서관에서 확인해 주세요.' };
  return place;
}

export function campusPlaces(places: Place[]) {
  const campus = places.filter(p => p.id !== 'cafe').map(placeInfo);
  return [...campus, ...cafes.filter(c => !campus.some(p => p.id === c.id || p.name === c.name))];
}

export function matchesPlace(p: Place, query: string) {
  const clean = (s: string) => s.replace(/\s/g, '').toLowerCase();
  return clean([p.name, p.location, ...p.tags].join(' ')).includes(clean(query));
}
