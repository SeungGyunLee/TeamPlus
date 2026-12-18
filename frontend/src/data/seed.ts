import { campusPlaces } from './cafes';
import { AppData, NEW_GROUP_MEMBER_NAMES, Place } from '../domain/model';
export function initialData(): AppData {
  return { version: 1, seedNamesVersion: 3, theme: 'light', reservations: [], groups: [{ id: 'first-meet', name: '오픈소스 프로젝트', ownerId: 'local-owner', inviteCode: null, updatedAt: '2026-11-01T00:00:00.000Z', members: [
    { id: 'min', name: NEW_GROUP_MEMBER_NAMES[0], busy: ['0-0','0-1','1-2','2-3','3-0','4-4'] },
    { id: 'jun', name: NEW_GROUP_MEMBER_NAMES[1], busy: ['0-0','1-1','1-2','2-4','3-2','4-3'] },
    { id: 'seo', name: NEW_GROUP_MEMBER_NAMES[2], busy: ['0-1','1-2','2-0','3-4','4-0','4-3'] },
  ] }] };
}
export const PLACES: Place[] = campusPlaces([
  { id: 'jiphyeon', name: '집현전', category: '교내', location: '광운대학교 · 교내 학습 공간', capacity: 8, tags: ['그룹 스터디', '화이트보드', '가상 예약'], description: '아이디어를 모으고, 함께 집중하는 시간. 인원에 맞는 작은 스터디룸에서 팀 프로젝트를 이어가세요.', note: '호실·인실·운영시간은 가상 예약을 위한 예시입니다. 실제 시설 정보 및 예약 정책과 다릅니다.', reservable: true },
  { id: 'reading', name: '중앙도서관 라운지', category: '교내', location: '광운대학교 · 중앙도서관', capacity: 6, tags: ['개방형', '조용한 대화', '콘센트'], description: '수업 사이 짧은 회의와 자료 정리를 위한 개방형 공간입니다. 함께 앉아 다음 할 일을 정리해 보세요.', note: '실제 좌석 현황을 제공하지 않습니다. 위치·수용 인원·시설은 예시입니다.', reservable: false },
]);
