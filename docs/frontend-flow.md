# KW Meet 최종 기능 구조도

![KW Meet 최종 기능 구조도](../frontend/docs/kw-meet-final.png)

[고해상도 PNG](../frontend/docs/kw-meet-final.png) · [벡터 원본 SVG](../frontend/docs/kw-meet-final.svg)

## 중앙도서관 앱 실행 검증 · 2026-12-18

Android 36 에뮬레이터에 Google Play에서 광운대학교 중앙도서관 3.6을 설치했습니다. KW Meet 자체 APK의 집현전 상세에서 **집현전 실시간 현황·예약**을 한 번 눌러 도서관 앱의 로그인 화면까지 이동했습니다.

| KW Meet 집현전 상세 | 중앙도서관 앱 실행 | 도서관 로그인 화면 |
| --- | --- | --- |
| ![현황·예약 버튼](../frontend/docs/screenshots/kw-native-before.png) | ![도서관 시작 화면](../frontend/docs/screenshots/kw-native-transition.png) | ![도서관 로그인 화면](../frontend/docs/screenshots/kw-native-after.png) |

- Android 실행 기록에서 호출 앱은 `kr.kwmeet.campus`, 도착 화면은 `idoit.slpck.kwangwoon/.LoginSec`으로 확인했습니다.
- 직접 실행 시연에는 KW Meet 자체 APK를 사용합니다. Expo Go에서는 앱이 설치된 상태에서도 Google Play로 이동했습니다. 도서관 앱과 Play 스토어가 모두 없는 환경에서는 웹 설치 페이지까지 확인했습니다.
- KW Meet의 호실별 시간은 시연용입니다. 실제 현황 조회와 예약은 도서관 앱에서 진행합니다. 사용자가 확정한 호실과 시간을 입력하면 Google 캘린더에 저장할 수 있습니다.

<details>
<summary>2026-11-14 당시의 개발 기록 보기</summary>


🟢 기존 시연 또는 실행 검증 완료 · 🟡 구현 후 Android 화면 검증 필요 · 🔴 미구현 · ⚪ 범위 제외 또는 외부 확인 필요

```mermaid
flowchart TD
  A["앱 실행"] --> H["홈 · 기존 화면"]
  Login["로그인·회원가입 · 범위 제외"] -. "설계 단계" .-> H
  H --> G["모임 생성·관리 · 서버 연동"]
  G -. "설계 단계" .-> Invite["팀원 초대 수락 · 미구현"]
  G --> M["팀원 등록·수정"]
  M --> T["개인 시간표 입력·저장"]
  T --> V["공통 공강 확인"]
  V --> Q["자연어 조건 및 날짜 입력 · 신규"]
  G --> D["과제 공지 분석 · 신규"]
  D --> S["마감일 확인 및 회의 단계 · 신규"]
  S -->|"권장 날짜 사용"| Q
  Q -->|"추가 질문이 있는 경우"| F["추가 답변 입력"]
  F --> Q
  Q --> R["추천 점수·이유 확인 · 신규"]
  R --> P["추천 장소 상세 · 신규"]
  H --> L["장소 목록·상세 · 서버 연동"]
  L --> U["호실별 시연 가능 시간"]
  P --> X["중앙도서관 앱 열기 · 신규"]
  U --> X
  X -. "외부 서비스" .-> Book["실제 집현전 예약 · 범위 제외"]
  X -->|"앱을 열 수 없을 때"| Web["공식 안내·설치 링크"]
  P -->|"선택한 시간"| C["캘린더 일정 작성 · 신규"]
  X -->|"앱 복귀 후 선택"| C
  C -->|"외부 앱에서 확인"| Save["이벤트 저장 · 기기 확인 필요"]
  C -->|"나중에 하기"| P
  H --> Local["로컬 시연 모드 · 기존"]
  Local --> Demo["가상 예약·내역 · 기존"]

  classDef done fill:#dcf4e6,stroke:#23835b,color:#153b2a
  classDef partial fill:#fff1c7,stroke:#af7b12,color:#51370a
  classDef missing fill:#fbe0e1,stroke:#b93e49,color:#611d21
  classDef outside fill:#edf0f4,stroke:#788496,color:#343d4d
  class A,H,Local,Demo done
  class G,M,T,V,Q,F,R,P,L,U,D,S,X,Web,C partial
  class Invite missing
  class Login,Book,Save outside
```

| 기능 | UI 구현 | API 연동 | 테스트 | 비고 |
|---|---|---|---|---|
| 홈 화면 | 기존 | 모임 목록·최근 모임 공강 | 기존 Android 시연, 새 연결 HTTP 검증 | 앱은 홈에서 시작 |
| 모임 관리 | 기존 UI에 서버 입력 상태 추가 | 목록·상세·생성·이름 수정·삭제 | HTTP 조회·수정·삭제 통과 | 기본 팀원 건우·승균·휘서 |
| 팀원 관리 | 기존 | 추가·이름 수정·삭제 | HTTP 통과 | 서버 모드 1~12명 |
| 시간표 입력 | 기존 그리드 | 팀원 PATCH·모임 재조회 | 시간표 키 저장·복원 HTTP 통과 | 월~금 6교시 |
| 공통 공강 | 기존 그리드 | 공강 블록과 참석자 ID | 30칸·전원 공강 수·멤버 ID HTTP 통과 | 서버의 순위와 수준 사용 |
| 장소·호실 | 기존 + 시연 시간표 | 장소와 호실 목록·상세·날짜 조회 | HTTP 통과 | 현황은 시연 점유 값 |
| 자연어 입력 | 신규 | conditions | 테스트 응답의 질문·답변, 미설정 503 확인 | 실제 Claude 미호출 |
| AI 추천 결과 | 신규 | recommendations | 날짜, 후보, 점수, 이유, 빈 결과, 422 확인 | 서버 계산과 테스트용 AI |
| 중앙도서관 연결 | 신규 | Android 앱 실행·공식 안내 링크 | 패키지 출처 확인, 실기기 미검증 | 설치된 앱과 예약 화면 확인 필요 |
| 캘린더 등록 | 신규 | Android INSERT, Google Calendar 웹 양식 | KST 변환·OS 인텐트 대상 확인 | 외부 앱에서 사용자 저장 필요 |
| 과제 공지 분석 | 신규 | assignments 목록·상세·POST·마감일 PUT | 테스트 응답 및 마감일 갱신 HTTP 통과 | 단계 날짜 범위는 재계산 없이 추천에 전달 |
| 로그인·초대 수락 | 없음 | 범위 제외 | 해당 없음 | 인증·계정 연결 서버 필요 |

점선은 검증 대상 앱 내부에서 완료되지 않는 설계 또는 외부 서비스 단계입니다. 초록색 홈은 기존 MVP 시연 이력을 기준으로 표시했습니다. 서버 모드의 홈 API는 HTTP로 확인했습니다.

</details>
