# 추가 기능 9개 구현 명세 (2026-12-09)

사람 지시: `docs/feature-ideas.md`의 9개를 **모두 구현**한다. 개발 기록은 사람(unhappy1030)이 개발한 것으로 `docs/reports/unhappy1030.md`에 남긴다. Supabase SQL(`supabase/migrations/003_features.sql`)은 사람이 다음 날 아침에 실행한다. **그 전에도 앱이 깨지면 안 된다**: 003이 없으면 새 기능은 "곧 열려요" 안내만 보이고 나머지는 그대로 동작해야 한다.

공통 규칙
- 데스크톱(1280·1440) 라이트·다크 기준. 디자인은 `docs/redesign.md` 9장 v3 토큰을 쓴다(`--accent`, `--g-1~4`, `--paper`, `--wood`, `--shadow-paper`).
- `el()`로 DOM을 만들고 `innerHTML`은 쓰지 않는다(검색 강조도 텍스트 노드로).
- 담당 파일 밖은 수정 금지. 필요하면 해당 담당자에게 메일.
- 검증: `node --input-type=module --check < 파일`, 목 하네스(`scratchpad/shot.mjs`)를 **복사해서** 새 API(아래) 목을 추가해 확인. 원본 shot.mjs는 고치지 말 것.
- 커밋 금지.

## API (main-claude가 작성 완료, 그대로 쓰기)

| 파일 | 함수 | 설명 |
|---|---|---|
| `api/entries.js` | `listFeed`, `getEntry`, `listGroupEntries`, `listMyEntries` | 003 이후 글에 `photo_path`, `open_at`, `question_id`가 붙는다. 003 전에는 없다(undefined) |
| | `hasV3()` | 003 적용 여부(글을 한 번 읽은 뒤 정확) |
| | `createEntry({ title, body, groupIds, photoPath, openAt, questionId })` | 003 전에는 사진·공개일이 있으면 `NotReadyError` |
| | `listSealed()` | 남이 쓴 봉인 글 `[{ id, author_name, created_at, open_at, group_ids }]`, 003 전엔 `[]` |
| `api/social.js` | `listComments(entryId)`, `addComment(entryId, body)`, `deleteComment(id)` | 댓글 `{ id, body, created_at, author_id, author: { display_name } }` |
| | `listStamps(entryId)`, `toggleStamp(entryId)` | 도장 `{ user_id, created_at, user: { display_name } }`, toggle 결과 true=찍힘 |
| `api/photos.js` | `uploadPhoto(file)` → path, `photoUrl(path)` → 서명 URL 또는 null | 1600px JPEG로 줄여 올림 |
| `api/notReady.js` | `NotReadyError`, `isMissing(error)` | `err instanceof NotReadyError`면 "곧 열려요" 안내 |

라우터: `#/write?q=3`처럼 `?` 뒤 값은 `render(container, params)`의 `params.query`(URLSearchParams). 새 경로 `#/archive`(page `archive`, 상단 메뉴 '달력') 추가 완료. CSS 파일 `css/archive.css`, `css/features.css`, `css/print.css`(media=print) 링크 완료(빈 파일).

## 기능별 명세와 담당

### ① 글쓰기 임시 저장 — code2 (`pages/write.js`, `css/write.css`)
- 제목·본문·선택 그룹·타임캡슐 날짜를 입력할 때마다 600ms 디바운스로 `localStorage['moa-draft']`에 `{ title, body, groupIds, openDate, savedAt }` 저장.
- 다시 들어오면 원고 위에 종이 쪽지: "작성 중인 글이 있어요 · 12월 9일 오후 11:40" + [이어 쓰기] [지우기]. 저장 성공 시 삭제. 하단에 작게 "자동 저장됨 · 이 브라우저에만" 상태 문구.
- localStorage 접근은 try/catch.

### ② 달력·아카이브 + 이 날의 기억 — code2 (`pages/archive.js` 신규, `css/archive.css`)
- `listFeed()`로 읽을 수 있는 글 전체. 월 달력(일~토), 이전/다음 달, 오늘 표시. 글 쓴 날은 점(그 날 글의 첫 그룹 색, 나만 보기는 `--dim`), 편수가 많을수록 진하게(1/2/3+). 연속 일수 표시는 하지 않는다.
- 날짜 클릭 → 오른쪽(또는 아래) 종이 패널에 그날 글 목록(entryRow 재사용). 키보드로 날짜 이동(화살표) 가능하면 좋음.
- **이 날의 기억**: 오늘과 같은 월·일, 지난 해 글이 있으면 맨 위에 액자 한 점("1년 전 오늘"), 없으면 숨김.
- 디자인: 종이 달력 한 장(벽에 걸린 달력, 위에 집게 하나), 날짜 숫자는 모노.

### ③ 오늘의 질문 — code1 (`js/data/questions.js` 신규, 피드) + code2 (글쓰기 받기)
- code1: `questions.js`에 한국어 질문 60개 이상 배열과 `todayQuestion(date = new Date())` → `{ id, text }`. 한국 시간 기준 날짜로 순번(같은 날 모두 같은 질문). 피드 히어로 아래에 '오늘의 질문' 종이 쪽지 + [이 질문으로 쓰기] → `#/write?q=<id>`.
- code2: 글쓰기에서 `params.query.get('q')`가 유효하면 원고 위에 질문 표시, 제목칸 비어 있으면 질문으로 채움, 저장 시 `questionId` 전달. 질문 문구는 `questions.js`에서 import.

### ④ 그룹 전시회 모드 — code1 (`pages/group.js`, `components/galleryWall.js` 또는 신규 `components/exhibition.js`, `css/group.css`)
- 그룹 상세 전시벽 위 [전시 보기] 버튼 → 전체 화면(`requestFullscreen` 가능하면) 어두운 전시실. 액자 한 점씩 스포트라이트를 받으며 6초마다 자동 넘김(교차 페이드 + 살짝 줌), 하단에 제목·작성자·날짜 캡션과 진행 막대.
- 스페이스 = 멈춤/재생, ←/→ = 이전/다음, Esc = 나가기. 마우스 움직이면 조작 버튼 표시. reduced-motion이면 자동 넘김 없이 수동.
- 대상: 그 그룹 글 전체(최근 30편 제한), 오래된 순.

### ⑤ 인쇄·PDF 일기장 — code1 (`pages/group.js`, `css/print.css`)
- 그룹 상세에 [일기장 인쇄] → 인쇄 전용 DOM(`.print-book`)을 body 끝에 붙이고 `window.print()`, `afterprint`에 제거.
- 표지 1장(그룹 이름, 멤버, 기간 "2026.11.20 — 2026.12.09", MOA 로고) + 글마다 1장(날짜줄, 제목, 작성자, 본문, 사진 있으면 사진). A4 세로, 여백 18mm, 세리프 본문.
- `print.css`(media=print)에서 `.print-book` 외 모두 숨김.

### ⑥ 화면 검색 — code1 (`pages/feed.js`, `pages/group.js`, `components/entryTile.js`/`entryRow.js`)
- 피드 '모든 기록' 머리와 그룹 '목록으로 보기' 영역에 검색 칸(돋보기 아이콘 + "불러온 글에서 찾기"). 입력 시 제목·본문(공백 정리, 대소문자 무시) 포함하는 글만 표시, 일치 부분 `<mark>`(텍스트 노드 분할). 결과 수 표시, 없으면 emptyState. Esc로 지우기. 그룹 필터와 함께 동작.

### ⑦ 댓글·'읽었어요' 도장 — main-gpt (`components/entrySocial.js` 신규, `css/features.css`) + code2 (`pages/entry.js`에 붙이기 한 줄)
- `entrySocial(entry, { me })` → section 하나를 돌려준다. code2가 글 상세 종이 아래에 붙인다(`me` = 세션 user id·표시 이름).
- 도장: [읽었어요] 둥근 도장 버튼(누르면 잉크 도장이 찍히는 짧은 애니메이션, 그룹 색), 옆에 찍은 사람 이름 목록. 작성자 본인은 버튼 대신 "N명이 읽었어요".
- 댓글: 오래된 순 목록(이름·시간·본문, 내 댓글은 [삭제]), 아래 입력(300자, 글자 수 표시, Ctrl+Enter 저장). 낙관적 추가 후 실패 시 되돌림.
- `NotReadyError`면 섹션 전체를 "댓글과 도장은 곧 열려요" 작은 안내로.

### ⑧ 사진 한 장 첨부 — code2 (글쓰기·글 상세) + code1 (카드 표시)
- code2 글쓰기: 원고 아래 '사진 한 장' 칸 — 클릭·끌어 놓기로 고르면 즉시 미리보기(로컬 objectURL), [빼기]. 저장 버튼 누를 때 `uploadPhoto` → `createEntry({ photoPath })`. 업로드 중 진행 표시. `NotReadyError`면 "사진은 곧 열려요" 안내 후 사진 없이 저장할지 확인.
- code2 글 상세: `photo_path` 있으면 종이 위쪽에 사진(폴라로이드처럼 흰 테두리, 살짝 기울기), `photoUrl()` 비동기.
- code1: 빨랫줄 카드·벽 격자 카드·전시벽 액자에 사진이 있으면 카드 위쪽에 사진(높이 고정, object-fit cover, lazy). 사진 URL은 `photoUrl()`, 실패하면 사진 없이.

### ⑨ 타임캡슐 — code2 (글쓰기·글 상세) + code1 (피드 봉인 편지)
- code2 글쓰기: [타임캡슐로 보내기] 토글 → 날짜 선택(`<input type="date">`, 내일~1년 뒤). 저장 시 그 날짜 한국시간 09:00을 ISO로 `openAt`. 공유 그룹 없으면 비활성. '부치기' 연출은 봉투에 밀랍 도장이 찍히는 변형.
- code2 글 상세: 내 글이 아직 봉인 중이면 상단에 "12월 25일 오전 9시에 그룹에 공개돼요 · D-16" 띠.
- code1 피드: `listSealed()` + 내 봉인 글(`open_at`이 미래)을 '봉인된 편지' 줄로(빨랫줄 위 또는 아래 별도 줄): 봉투 카드(그룹 색 밀랍 도장, "강주아의 편지 · 12월 25일에 열려요", 남은 날 D-n). 누르면 흔들리며 "아직 열 수 없어요". 내 봉인 글은 눌러서 글로 이동 가능. 피드 일반 목록에서는 내 봉인 글도 봉투 모양으로.

## 담당 파일 정리
- main-claude: `api/*`, `supabase/*`, `js/main.js`, `index.html`, `css/base.css`, `docs/*`
- code1: `js/data/questions.js`(신규), `pages/{feed,group}.js`, `components/{clothesline,galleryWall,entryTile,entryRow,entryList,dragScroller}.js`, 신규 `components/exhibition.js`·`components/searchBox.js`·`components/sealedLetters.js` 등, `css/{feed,group,print}.css`
- code2: `pages/{write,entry,archive,my,groups}.js`, `css/{write,entry,archive,my,groups}.css`, `components/{pageHead,emptyState,field,metaLine,viewToggle}.js`
- main-gpt: `components/entrySocial.js`(신규), `css/features.css`, 로그인·가입·소개·404 + 최종 QA

## 마지막 단계 (기능 9개 완료 후): 팀원 과제 7개 재반영 — main-claude 주도
강주아 01~04, 김예은 05~07 함수(`docs/reports/*.md`의 제출 코드, 반영 때 고친 점 포함)를 v3 구조에 다시 넣는다. 파스텔 테마(06)는 v3 팔레트에 어울리는 파스텔 토큰으로 다시 짜고, 토글 위치를 main-gpt와 상의해 정한다.
