# TeamPlus Frontend · KW Meet Android

## 최종 기능 구조도 · 2026-12-18

![계정과 모임 관리, 공강과 과제 분석, 추천과 공유, 중앙도서관 앱 실행 및 Google 캘린더 저장](docs/kw-meet-final.png)

[원본 SVG](docs/kw-meet-final.svg) · [Android 검증 화면과 기능 범위](../docs/frontend-flow.md)

서버 연동 모드와 API 검증 실행법은 [프론트엔드 개발 명세서](../docs/frontend.md)에 있습니다.

광운대학교 학생들의 모임 일정 조율과 장소 탐색을 위한 React Native 앱입니다. **KW Meet**은 TeamPlus API를 연결해 실행할 수 있으며 기기 내 시연 모드도 제공합니다.

## 기기 내 시연 모드

- 홈, 모임·팀원 관리, 팀원별 시간표, 공통 공강, 장소 목록·상세, 집현전 가상 예약, 예약·취소 내역, 설정의 9개 화면.
- 새 모임의 기본 팀원 건우·승균·휘서. 이름 편집, 팀원 추가·삭제, 모임 삭제와 확인 모달.
- 월~금 × 6교시의 반복 시간표. 09:00~18:00를 90분씩 구분하며 팀원별로 저장합니다.
- 시간대별 참석·불참 인원과 명단, 참석 가능 인원 내림차순 정렬. 동률은 요일·교시순입니다.
- 더미 장소 검색·분류 및 상세 정보. 장소 데이터는 시연용이며 AI 추천 점수는 제공하지 않습니다.
- 집현전 가상 예약: 모임·호실·날짜·1시간 슬롯 선택, 확인, 예약 완료와 취소.
- 방 중복, 같은 모임의 동시간 다른 방 예약, 정원 초과, 과거·잘못된 날짜·시간을 검증합니다.
- AsyncStorage 저장·복원, 쓰기 직렬화, 저장 실패 안내·재시도 및 손상 데이터 원본 보존.
- 라이트 기본값, 다크, 시스템 테마. Pretendard·의미별 색상 토큰·Reanimated 효과.

## 서버 모드

- 이메일로 가입하거나 로그인합니다. 새 모임에는 생성자가 먼저 추가되고, 받은 초대에서 수락하거나 거절할 수 있습니다.
- 모임, 팀원, 시간표, 공강과 장소 데이터를 TeamPlus API로 조회하고 저장합니다. 기기에 저장한 로그인 정보는 Android에서 암호화합니다.
- 자연어 추천과 과제 공지 분석에는 백엔드의 Claude 설정이 필요합니다. 테스트 서버로도 화면을 검증할 수 있습니다.
- **집현전 실시간 현황·예약**을 누르면 Android에서 광운대학교 중앙도서관 앱을 엽니다. 앱이 없으면 Google Play의 해당 앱으로, Play 스토어가 없으면 브라우저의 설치 페이지로 이동합니다. 설치 후 도서관 앱에서 집현전을 선택하세요. KW Meet 내부의 호실별 시간은 시연용입니다.
- 확정한 예약을 기록할 때 TeamPlus API의 호실 목록에서 선택합니다. Google OAuth가 설정된 서버에서는 앱의 **Google 캘린더에 저장**을 누르고 권한을 허용하면 선택한 Google 계정의 기본 캘린더에 기록됩니다. 다른 환경에서도 **Google 캘린더에서 작성**으로 작성 화면을 열 수 있습니다.

Google Calendar API를 사용 설정한 OAuth 웹 클라이언트의 ID, 보안 비밀번호, 승인된 리디렉션 URI를 백엔드의 `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, `GOOGLE_CALENDAR_REDIRECT_URI`에 설정합니다. 프론트엔드에는 `EXPO_PUBLIC_GOOGLE_CALENDAR_SAVE=1`을 설정합니다.

Android 에뮬레이터로 로컬 검증할 때는 백엔드를 포트 8769에서 실행하고 `adb reverse tcp:8769 tcp:8769`를 적용합니다. 프론트엔드 API 주소에는 `http://127.0.0.1:8769`를, 서버와 Google OAuth 클라이언트 양쪽 콜백 주소에는 `http://127.0.0.1:8769/api/calendar/google/callback`을 지정합니다.

운영 연결은 `frontend/.env.local`의 `EXPO_PUBLIC_API_URL=https://teamplus-api-653966834470.asia-northeast3.run.app`으로 설정합니다. 주소 끝에 `/api`를 붙이지 않습니다. 자동 통합 검사는 로컬 테스트 서버에서 실행합니다.

## 설치 및 실행

Node.js LTS와 pnpm 10.28.2를 준비하고 저장소 루트에서 실행합니다.

```powershell
cd frontend
npm install --global pnpm@10.28.2
pnpm install --frozen-lockfile
pnpm start
```

Android 폰과 PC를 같은 네트워크에 연결하고 **Expo SDK 57을 지원하는 Android Expo Go**로 QR을 스캔합니다. 호환 클라이언트는 [Expo Go 다운로드 페이지](https://expo.dev/go)에서 확인할 수 있습니다. 이 앱의 Expo 버전은 57.0.31입니다.

Windows에서는 `Start-KWMeet.cmd`로 실행할 수도 있습니다. 이 실행기는 일반 Node.js 설치를 우선 사용하며, 기존 개발 PC에서는 번들 런타임을 보조 경로로 찾습니다.

### PC Android 에뮬레이터

Android Studio에서 SDK와 가상 기기를 준비하고 `ANDROID_HOME` 및 필요한 Java 환경을 설정한 뒤 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File .\Start-KWMeet.ps1 -Task emulator
```

또는 `Run-Android.cmd`를 실행합니다. 실행기는 기존 가상 기기를 사용하고, 없으면 `KW_Meet_API_36` 또는 첫 번째 AVD를 선택합니다. localhost는 IPv4 우선으로 사용합니다. 개발 서버는 앱을 사용하는 동안 유지해야 합니다.

기존 개발 PC의 SDK·AVD·개발 서버나 가상폰의 사용자 데이터는 저장소에 포함하지 않습니다. 새 PC에서는 별도로 준비해야 합니다. PC별 메모리·GPU·하드웨어 가속 설정에 따라 실행 속도가 달라집니다.

## 검증

```powershell
pnpm typecheck
pnpm test
pnpm check:expo
pnpm bundle:android
```

Windows 통합 검사는 `powershell -ExecutionPolicy Bypass -File .\Start-KWMeet.ps1 -Task check`로 실행합니다.

단위 테스트는 공강, 예약, 과제 진행, 공유, 인증 헤더, 권한과 세션 저장을 다룹니다. 기기별 화면 검증은 아래 작업 기록에서 확인할 수 있습니다.

- [저장소 반영 시 검증 기록](docs/REPOSITORY_VALIDATION.md)
- [앞선 개발 PC 검증 기록](TEST_REPORT.md): 2026-11-01 시점의 기록입니다. 당시의 미업로드 상태·개인 PC 경로는 역사적 기록입니다.
- [Android 수동 체크리스트](docs/ANDROID_QA.md): 모든 항목의 자동 통과를 뜻하지 않습니다.

Android JS 번들 생성은 APK 생성·설치와 별개입니다. `pnpm android`는 Android 네이티브 개발 빌드를 시도하며 SDK/JDK/NDK 등 별도 도구가 필요합니다. `eas.json`은 빌드 설정 예시이며 EAS 업로드나 스토어 배포는 수행하지 않았습니다.

## 코드 구조

```text
app/                 Expo Router 화면 및 탭·스택
src/components/      공통 UI·시간표 그리드·확인 모달
src/theme/           라이트·다크 테마 토큰
src/domain/          타입·공강 계산·예약 검증
src/data/            시드 데이터·StoragePort·LocalRepository
src/state/           전역 상태·복원·저장·재시도
tests/               도메인 및 저장소 테스트
docs/                보고서 및 검증 문서
assets/              앱 아이콘·Pretendard 폰트
licenses/            외부 라이선스 원문
```

시연 모드의 시간표 수정은 화면 → `AppProvider.update()` → `LocalRepository.save()` → AsyncStorage 순서로 반영됩니다. 공강은 `availability()`와 `rankedAvailability()`로 계산하고, 예약은 `book()`에서 검증한 뒤 상태에 반영합니다. `cancel()`은 기록을 남긴 채 취소 상태로 바꿉니다.

서버 모드의 `AuthProvider`는 세션을 복원하고, `createApi()`는 서버 요청에 인증 헤더를 붙입니다. `canEditMember()`와 `canRemoveMember()`는 서버 권한에 맞춰 다른 계정의 시간표 편집과 팀원 삭제 버튼을 제어합니다. 기기 내 시연 모드의 예약과 팀원 데이터는 로컬 저장소에 보관합니다.

## 작업보고서

[11-29 인증·초대 및 Android 검증](docs/AUTH_VALIDATION_2026-11-29.md)에서 실제 Claude, 캘린더·도서관 연결, 화면 캡처와 구조도를 확인할 수 있습니다.

[공강 시뮬레이션·과제 타임라인·공유 구현과 검증](docs/COLLABORATION_FEATURES.md)에서 추가 기능의 화면 흐름, 주요 함수와 테스트 방법을 확인할 수 있습니다.

[2026-11-01 프론트엔드 작업보고서](docs/TeamPlus_프론트엔드_작업보고서_2026-11-01.txt)는 **사용자가 수정한 바탕화면 파일을 바이트 그대로 복사한 문서**입니다. 주요 함수, 구현 범위, 미구현 기능과 협업 계획을 설명합니다. 작성 당시의 업로드 전 상태도 그대로 보존했으며, 이후 실제 진행 상태는 [Issue #3](https://github.com/SeungGyunLee/TeamPlus/issues/3)과 연결된 PR에서 확인합니다.

보고서 TXT의 BOM·줄바꿈을 유지하도록 `.gitattributes`에서 해당 파일의 줄바꿈 변환을 끕니다.

## 기술·라이선스

Expo 57.0.31, React Native 0.86.3, React 19.2.3, TypeScript 6.0.3, NativeWind 4.2.7, Reanimated 4.5.1, AsyncStorage 2.2.0을 사용합니다. 해석된 의존성은 `pnpm-lock.yaml`에 고정합니다.

React Native Reusables의 MIT 버튼 소스를 앱의 토큰·폰트·API에 맞게 수정했습니다. Pretendard는 SIL OFL 1.1, Lucide는 ISC입니다. 외부 소스 원문과 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 및 `licenses/`에 보존합니다.

## 알려진 제한

- 시연 모드의 데이터는 기기 단위입니다. 기기 데이터를 서버로 자동 이전하지 않습니다.
- 새 모임은 생성 즉시 저장됩니다. 편집 화면에서 돌아가는 동작은 생성 취소가 아닙니다.
- 수업은 주간 90분 블록, 예약은 날짜별 1시간 슬롯이며 자동 매핑하지 않습니다.
- 예약 시작 시각은 09~18시로 마지막 슬롯은 18:00~19:00입니다. 여러 시간을 한 번에 예약하지 않습니다.
- 저장 실패 시 안내와 재시도를 제공하지만 저장 전 앱을 닫으면 변경이 유실될 수 있습니다.
- 시설 이름·호실·인원·위치·운영 정보는 예시이며 실제 현황을 조회하지 않습니다.
