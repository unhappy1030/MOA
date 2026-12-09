# MOA 리디자인 명세 (2026-12-08)

레퍼런스: https://shutabug.com — 따뜻한 회백색 종이, 거의 검정 잉크, 세리프 본문, 고정폭 메타, 얇은 선, 거의 각진 모서리, 넓은 여백, 큰 타이포그래피, 차분한 등장 애니메이션. 그대로 베끼지 않고 이 분위기를 '함께 쓰는 일기'에 옮긴다.

목표: **예쁘고 세련되고 완성도 있게.** 기능보다 마감 품질이 우선. 모든 화면이 같은 시스템으로 보여야 한다.

## 0. 원칙과 제약

- **순수 JS, 빌드 없음.** ES 모듈 + `el()` (ui.js). 프레임워크·npm 금지. CDN은 글꼴만.
- **Supabase(DB·SQL·RLS) 변경 금지.** 필요한 데이터는 기존 테이블을 `select`로만 읽는다. 쓰기는 기존 RPC(create_group, join_group, create_entry)만.
- **과제 기능 7개는 넣지 않는다** (+글쓰기 떠 있는 버튼, 초대코드 복사, 메타 세 줄, 이모티콘, 글 수정, 테마 선택, 미리보기). 나중에 팀원 코드로 다시 넣는다. 단, 그 기능이 들어갈 자리를 막는 구조는 피한다.
- 사용자 입력은 `textContent`/`el()`만. `innerHTML` 금지.
- 색·글꼴·간격·곡률·속도는 **`css/base.css` `:root` 토큰만** 쓴다. 다른 CSS 파일에 hex 값 금지.
- 접근성: 키보드로 모든 동작 가능, 포커스 링 보임, 대비 본문 4.5:1 / 큰 글자·UI 3:1, `prefers-reduced-motion` 존중, 터치 영역 44px.
- 반응형: 데스크톱 우선, 1024·768·480 구간. 480 이하에서 가로 스크롤 없음.
- 한국어 문구는 짧고 다정하게 ('~해요'). 영어 라벨은 장식용(메타·섹션 번호)으로만.

## 1. 디자인 토큰 (`css/base.css`)

### 색

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| `--bg` | `#F2F2F0` | `#0E0D0B` | 페이지 배경 (종이) |
| `--paper` | `#F7F6F2` | `#151411` | 카드·입력 등 살짝 뜬 면 |
| `--ink` | `#111110` | `#ECEBE6` | 본문·제목 |
| `--dim` | `#686865` | `#9C9A93` | 보조 글자·메타 |
| `--line` | `color-mix(in srgb, var(--ink) 14%, transparent)` | 같음 | 구분선 |
| `--line-strong` | `color-mix(in srgb, var(--ink) 55%, var(--bg))` | 같음 | 입력 밑줄·강조선 |
| `--panel` | `color-mix(in srgb, var(--ink) 4%, var(--bg))` | 같음 | hover 배경, 빈 상태 |
| `--veil` | `color-mix(in srgb, var(--bg) 72%, transparent)` | 같음 | 상단바 반투명 |
| `--error` | `#A40000` | `#FF8A82` | 오류 글자 |
| `--live` | `#17703C` | `#5FC48A` | 성공·'새 글' 점 |

버튼 기본: 배경 `--ink`, 글자 `--bg`. 보조 버튼: 투명 배경 + `--line-strong` 테두리.

### 글꼴

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
```

| 토큰 | 값 | 용도 |
|---|---|---|
| `--font-display` | `"Instrument Serif", "MaruBuri", serif` | 로고, 큰 제목, 숫자. 라틴은 Instrument Serif, 한글은 마루부리로 떨어진다 |
| `--font-body` | `"MaruBuri", "Noto Serif KR", serif` | 일기 본문, 제목 |
| `--font-ui` | `"Pretendard Variable", Pretendard, system-ui, sans-serif` | 버튼, 입력, 메뉴, 안내 문구 |
| `--font-mono` | `"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace` | 날짜, 개수, 섹션 번호, 라벨 |

타입 스케일 (clamp로 반응형):

| 토큰 | 크기 | 쓰임 |
|---|---|---|
| `--t-hero` | `clamp(56px, 9vw, 128px)` / line-height .92 / letter-spacing -.03em | 화면 첫 큰 제목, 로고 워드마크 |
| `--t-h1` | `clamp(40px, 5.5vw, 72px)` / 1.0 | 화면 제목 |
| `--t-h2` | `clamp(26px, 3vw, 36px)` / 1.15 | 카드 제목, 섹션 제목 |
| `--t-body` | `18px` / 1.85 | 일기 본문 |
| `--t-ui` | `15px` / 1.5 | UI |
| `--t-meta` | `12px` / 1.4, letter-spacing .06em, 라틴 대문자 | 메타 (mono) |

### 간격·모양·움직임

- 간격 4px 단위: `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-6` 24 · `--s-8` 32 · `--s-12` 48 · `--s-16` 64 · `--s-24` 96 · `--s-32` 128
- 곡률: `--r-sm` 2px, `--r-md` 4px, `--r-pill` 999px. 카드·입력·버튼은 2~4px. 둥근 알약은 칩에만.
- 그림자 쓰지 않는다 (예외: 떠 있는 메뉴 시트).
- 움직임: `--ease-out: cubic-bezier(.22,1,.36,1)`, `--ease-soft: cubic-bezier(.2,.7,.2,1)`, `--dur-1` 160ms, `--dur-2` 320ms, `--dur-3` 640ms.
- 레이아웃: `--max` 1280px, 좌우 여백 `clamp(20px, 4vw, 56px)`, 12열 그리드 gap 24px.
- 종이 질감: `body`에 아주 옅은 노이즈(SVG data URI, opacity .035)를 `::before` 고정 레이어로. 다크에서는 더 옅게.

## 2. 공통 틀 (`index.html`, `css/base.css`, `js/main.js`)

### 상단바

```
MOA.                         피드   그룹   내 일기   글쓰기        로그아웃
```

- 높이 72px, `position: sticky`, 배경 `--veil` + `backdrop-filter: blur(14px)`, 아래 `--line`. 스크롤을 내리면 높이 56px로 줄고 로고가 작아진다 (`main.js`가 `body.is-scrolled` 토글).
- 로고 `MOA.`: `--font-display` 30px, 점은 `--dim`.
- 메뉴: `--font-ui` 15px `--dim`, 현재 화면은 `--ink` + 아래 1px 밑줄 (`aria-current="page"`, main.js가 경로로 설정).
- 768 이하: 메뉴를 숨기고 오른쪽에 `메뉴` 텍스트 버튼 → 화면 전체를 덮는 시트(배경 `--bg`)에 큰 세리프 링크(`--t-h2`)가 세로로. Esc·링크 클릭으로 닫힘, 열려 있을 때 body 스크롤 잠금, `aria-expanded`.

### 푸터

- 위 `--line`, 큰 워드마크 `MOA` (`--t-hero`, `--font-display`), 그 옆/아래 한 줄 소개 "함께 쓰고, 함께 모으는 일기." 와 mono 메타 `© 2026 MOA · 공유 다이어리`, 링크(소개 `#/about`).

### 화면 전환

- `main.js`가 화면을 바꿀 때 `#app`에 `.page-enter` 클래스 → 320ms 페이드 + 8px 위로.
- 화면 안 `[data-reveal]` 요소는 IntersectionObserver로 들어올 때 페이드업, 순서대로 40ms 지연 (`--i` CSS 변수). reduced-motion이면 즉시 표시.
- 로딩 중: 화면 제목 자리에 mono `불러오는 중…` + 얇은 진행 선(상단바 아래 1px, `--ink`, 애니메이션).
- 화면 이동 시 맨 위로 스크롤, 문서 제목 `document.title = '<화면> — MOA'`.

### 경로

| 경로 | 화면 파일 | 로그인 필요 |
|---|---|---|
| `/` | `feed` (새) | O |
| `/groups` | `groups` | O |
| `/group/:id` | `group` | O |
| `/entry/:id` | `entry` (새) | O |
| `/write` | `write` | O |
| `/my` | `my` | O |
| `/about` | `about` (새) | X (로그인 여부 상관없이) |
| `/login`, `/signup` | `login`, `signup` | 비로그인 전용 |
| 그 외 | `notfound` (새) | X |

로그인 후 기본 화면은 `/` (피드). 로그인 화면에서 로그인하면 `#/`로.

## 3. 공통 컴포넌트 (`js/components/`, 파일 하나 = 함수 하나 export)

팀원 과제를 '이 파일의 이 함수'로 낼 수 있도록 작게 나눈다. 모두 `el()`만 쓴다. 각 파일 맨 위에 '이 파일이 하는 일' 한 줄 주석.

| 파일 | 함수 | 하는 일 |
|---|---|---|
| `pageHead.js` | `pageHead({ index, eyebrow, title, lead, aside })` | 화면 머리. mono 섹션 번호(`01`)·eyebrow, 큰 제목(`--t-h1`), 한두 줄 소개(`--dim`), 오른쪽 보조 요소(버튼 등) |
| `entryTile.js` | `entryTile(entry, { showGroup })` | 갤러리용 글 타일 (링크 `#/entry/:id`). mono 날짜, 세리프 제목(`--t-h2`), 본문 4줄 말줄임(`-webkit-line-clamp`), mono 작성자·그룹 |
| `entryRow.js` | `entryRow(entry, { showGroup })` | 리스트용 한 줄. 날짜 / 제목 / 그룹 / 작성자 열, hover 시 `--panel` 배경과 오른쪽 `→` |
| `entryList.js` | `entryList(entries, { view, showGroup, empty })` | view가 `'gallery'`면 타일 그리드, `'list'`면 행 목록. 비었으면 `emptyState` |
| `viewToggle.js` | `viewToggle(current, onChange)` | `갤러리 / 리스트` 두 글자 토글 (현재 것은 `--ink` + 밑줄, `aria-pressed`). 선택은 `localStorage('moa-view')`에 저장(try/catch) |
| `emptyState.js` | `emptyState({ title, body, action })` | 빈 상태. 얇은 테두리 상자, 세리프 문장, 선택 버튼 |
| `field.js` | `field({ label, input, hint })` | 라벨 + 입력 + 도움말 묶음. 입력은 밑줄형(아래 `--line-strong` 1px, 포커스 시 `--ink` 2px) |
| `metaLine.js` | `metaLine(parts)` | mono 메타 한 줄. 배열을 ` · `로 잇는다 (빈 값 제외) |

`ui.js`의 `el`, `formatDate`, `showError`는 그대로 둔다(팀원 과제가 쓴다). `entryCard`는 `entryTile`로 대체하되 이름은 남겨 둔다(`export const entryCard = entryTile` 같은 호환 한 줄 — 과제 미니 페이지와 맞추기 위해).

`formatDate` 외에 mono용 짧은 날짜가 필요하면 `ui.js`에 `formatShortDate(iso)` → `2026.11.26` 추가.

## 4. 화면별 명세

### 피드 `/` (새, `pages/feed.js`, `css/feed.css`)

- `pageHead`: 번호 `01`, eyebrow `FEED`, 제목 **"오늘의 기록"**, 소개 "내 그룹들에서 함께 쓴 일기가 모두 여기에 모여요.", 오른쪽에 `viewToggle`.
- 그 아래 그룹 필터 칩 줄: `전체` + 내 그룹 이름들 (가로 스크롤 가능, 선택 칩은 `--ink` 배경). 선택은 화면 안에서만 (주소 바꾸지 않음).
- 글 목록 `entryList(entries, { showGroup: true })`. 갤러리는 데스크톱 3열 / 1024 2열 / 768 1열. 첫 타일은 2열 폭의 큰 타일(최신 글 강조).
- 날짜 구분: 리스트 보기일 때 날짜가 바뀌는 곳에 mono 구분 줄 `2026.11.26 — 목요일`.
- 비었을 때: "아직 함께 쓴 일기가 없어요." + [그룹 만들기·참여] 버튼(→ `#/groups`) + [첫 글 쓰기](→ `#/write`).

### 그룹 목록 `/groups` (`pages/groups.js`, `css/groups.css`)

- `pageHead`: `02`, `GROUPS`, "그룹", 소개 "함께 일기를 모으는 작은 방들이에요."
- shutabug의 컬렉션 목록처럼: 그룹마다 한 줄, 아주 큰 세리프 이름(`--t-h1` 정도) + 위첨자 mono 글 수(`12`) + 오른쪽 mono 멤버 수(`4 MEMBERS`). hover 시 이름이 살짝 오른쪽으로(8px) 이동, 오른쪽에 `→` 나타남. 줄 사이 `--line`.
- 아래 두 칸 나란히(768 이하 세로): **새 그룹 만들기** / **초대 코드로 참여**. 각 칸은 mono 라벨, 밑줄 입력, 검정 버튼. 오류는 그 칸 안에 표시.
- 비었을 때: 목록 자리 `emptyState` "아직 속한 그룹이 없어요. 아래에서 첫 그룹을 만들어 보세요."

### 그룹 상세 `/group/:id` (`pages/group.js`, `css/group.css`)

- 히어로: mono `GROUP · 멤버 N명 · 글 M편`, 그룹 이름 `--t-hero`.
- 정보 줄 (2열, 768 이하 1열): 왼쪽 mono 라벨 `INVITE CODE` + 코드(mono 큰 글씨, `--panel` 상자) — 복사 버튼은 넣지 않는다(과제 02 자리). 오른쪽 `MEMBERS` + 멤버 이름들(세리프, 쉼표 대신 ` / `).
- `viewToggle` + `entryList(entries, { showGroup: false })`.
- 비었을 때: "이 그룹의 첫 일기를 남겨 보세요." + [글쓰기].
- 그룹을 찾을 수 없거나 멤버가 아니면(`PGRST116` 등): 영어 오류 대신 `emptyState` "그룹을 찾을 수 없어요. 초대 코드로 참여했는지 확인해 주세요." + [그룹 목록으로].

### 글 상세 `/entry/:id` (새, `pages/entry.js`, `css/entry.css`)

- 가운데 680px 칼럼. 위에 mono 경로 `← 피드` (뒤로: `history.length > 1`이면 `history.back()`, 아니면 `#/`).
- mono 메타: `2026.11.26 목 · 오후 3:07`, 제목 `--t-h1` 세리프, 작성자 줄 "jooah 씀".
- 본문 `--t-body`, `white-space: pre-wrap`, 첫 글자 살짝 크게(drop cap 아님, 첫 줄 약간 큰 정도는 선택).
- 아래 `--line` 후 "공유된 그룹" 칩들(링크 `#/group/:id`), 나만 보기면 mono `PRIVATE · 나만 보기`.
- 하단 이전/다음 글: 같은 피드 순서 기준이 어려우면 생략하고 [피드로 돌아가기]만.
- 없는 글이면 `emptyState` "글을 찾을 수 없어요."

### 글쓰기 `/write` (`pages/write.js`, `css/write.css`)

- 원고지 느낌의 집중 화면. 상단 mono `NEW ENTRY · 2026.12.08`.
- 제목 입력: 테두리 없는 큰 세리프(`--t-h1`), placeholder "제목".
- 본문 textarea: 세리프 `--t-body`, 테두리 없음, 내용에 따라 높이 자동 증가(input 이벤트로 `style.height`), placeholder "오늘은 어떤 하루였나요?"
- 공유 대상: mono 라벨 `SHARE WITH`, 그룹 칩 토글(체크박스를 칩처럼, 선택 시 `--ink` 배경), 아무것도 안 고르면 칩 줄 아래 mono `나만 보기`.
- 하단 고정 바(sticky bottom): 왼쪽 mono 글자 수 표시는 **넣지 않는다**(과제 후보), 오른쪽 [저장] 버튼. 저장 중 버튼 `저장 중…` 비활성.
- 저장 후 `#/entry/<새 id>`로 이동 (create_entry가 id를 돌려준다).

### 내 일기 `/my` (`pages/my.js`, `css/my.css`)

- shutabug Info 화면 느낌의 프로필 머리: mono `PROFILE`, 내 이름 `--t-hero`, 아래 3칸 숫자 (`글 12` / `그룹 3` / `첫 기록 2026.11.20`) mono 라벨 + 큰 display 숫자.
- `viewToggle` + `entryList(myEntries, { showGroup: true })`.
- 비었을 때: "아직 쓴 일기가 없어요." + [첫 글 쓰기].

### 로그인 `/login`, 가입 `/signup` (`pages/login.js`, `pages/signup.js`, `css/login.css`, `css/signup.css`)

- 화면을 2단으로: 왼쪽은 큰 타이포그래피 포스터 — `MOA.` (`--t-hero` 이상), 아래 세리프 문장 "함께 쓰고, 함께 모으는 일기.", mono `SHARED DIARY · SINCE 2026`. 오른쪽은 폼(밑줄 입력, 검정 버튼, 아래에 가입/로그인 전환 링크).
- 768 이하: 포스터가 위로 작아지고 폼이 아래.
- 로그인 화면에서는 상단바 숨김(지금처럼).

### 소개 `/about` (새, `pages/about.js`, `css/about.css`)

- MOA가 무엇인지 3~4 섹션: 번호 붙은 큰 문장들(`01 함께 쓰기`, `02 그룹에 모으기`, `03 나만 보기도 돼요`) — 각 섹션 왼쪽 mono 번호, 오른쪽 세리프 문단. 마지막에 만든 사람들(팀원 이름 자리) mono 목록.

### 404 (`pages/notfound.js`)

- 아주 큰 display `404`, 세리프 "길을 잃었어요.", [피드로] 버튼.

## 5. 데이터 (JS만, DB 변경 없음)

`js/api/` 에 함수 추가 (기존 함수는 시그니처 유지):

- `entries.js`
  - `listFeed()` → 내가 읽을 수 있는 모든 글(RLS가 걸러 줌) 최신순, `id, title, body, created_at, author:profiles(display_name), shares:entry_shares(group:groups(id, name))` → 각 글에 `groups: [{id, name}]`로 평탄화.
  - `getEntry(id)` → 같은 필드, `.single()`. 없으면 null.
  - `listMyEntries()`, `listGroupEntries()`도 `groups` 필드를 같은 모양으로 포함.
- `groups.js`
  - `listMyGroups()` → `id, name, invite_code, member_count, entry_count` (`group_members(count)`, `entry_shares(count)` 집계 사용).
  - `getGroup(id)` → 지금 모양 + `entry_count`.

## 6. 담당 (파일이 겹치지 않게)

| 담당 | 파일 |
|---|---|
| code1 | `index.html`, `css/base.css`, `js/main.js`, `js/ui.js`, `js/components/*` (공통 틀·컴포넌트 — **가장 먼저**) → 이후 `pages/feed.js`, `css/feed.css`, `pages/entry.js`, `css/entry.css` |
| code2 | `js/api/*.js` (먼저) → 이후 `pages/groups.js`, `pages/group.js`, `pages/my.js`, `pages/write.js` 와 각 css |
| main-gpt | `pages/login.js`, `pages/signup.js`, `css/login.css`, `css/signup.css`, `pages/about.js`, `css/about.css`, `pages/notfound.js` + 전체 디자인 QA(마지막) |
| main-claude | 명세, 리뷰, 통합, 미리보기 확인 |

공통 틀(base.css 토큰, 컴포넌트)이 나오기 전에 화면 작업을 시작해도 되지만, **이 명세의 토큰 이름·컴포넌트 함수 이름을 그대로 쓴다.** 필요한 공통 스타일이 없으면 자기 화면 CSS에 임시로 두고 답장에 적는다(base.css를 직접 고치지 않는다).

## 7. 완료 기준

- 모든 화면이 라이트·다크, 1280·1024·768·390 폭에서 깨지지 않는다.
- 키보드만으로 모든 화면 이동·폼 제출 가능, 포커스가 항상 보인다.
- 콘솔 오류 없음, `node --check` 통과.
- 빈 상태·로딩·오류 상태가 모든 화면에 디자인돼 있다.
- 미리보기: Pi `python3 -m http.server 5500 --bind 127.0.0.1` (web/) → `docs/dev-preview.md`.

---

## 8. 움직이는 갤러리 (2026-12-08 추가 — 최우선)

사람의 의도: **실제 갤러리처럼 움직이는 웹.** 정적인 잡지형이 아니라, 일기가 '걸려 있고, 흔들리고, 끌어서 넘기고, 펼쳐지는' 경험. 레퍼런스 CSS에서 확인한 동작: 줄에 걸린 작품의 흔들림(±1.6°), 드래그로 줄 당기기, 비스듬히 떨어지며 도착(arrive), 종이 3D 펼치기·접기(unfold/fold), 편지 부치기(posted), 드래그 릴(reel).

화면별 배치:

| 화면 | 갤러리 | 담당 |
|---|---|---|
| 피드 `/` | **빨랫줄** — 최근 글이 줄에 집게로 걸려 흔들림. 아래에는 기존 '모든 기록'(갤러리/리스트) 유지 | code1 |
| 그룹 상세 `/group/:id` | **전시실 벽** — 그 그룹의 글이 액자로 걸린 가로 전시 | code1 |
| 글 상세 `/entry/:id` | **종이 펼치기** — 접힌 종이가 3D로 펼쳐지며 글이 나타남 | code2 |
| 글쓰기 `/write` | **편지 부치기** — 저장하면 원고가 반으로 접혀 위로 날아간 뒤 글 상세로 | code2 |
| 그룹 목록 `/groups` | **떠오르는 카드** — 그룹 행에 마우스를 올리면 그 그룹 최신 글 카드가 커서를 따라 살짝 기울어 떠다님 | code2 |
| 로그인·가입 | 포스터에 장식용 작은 빨랫줄(샘플 카드 3장 흔들림, `aria-hidden`) | main-gpt |
| 소개 `/about` | 01~03 섹션을 드래그로 넘기는 **릴** (또는 스크롤에 따라 카드가 걸리는 연출) | main-gpt |

### 8.1 공통 드래그 엔진 `components/dragScroller.js` (code1)

```js
// viewport: overflow 숨긴 바깥, track: 옮길 안쪽. 반환: { scrollTo(x), scrollByItem(dir), destroy() }
export function dragScroller(viewport, track, { onMove, itemWidth, ariaLabel } = {})
```
- Pointer Events(마우스·터치·펜 공통), `setPointerCapture`, 6px 이상 움직여야 드래그로 판정(그 전엔 클릭 통과). 드래그 후 뒤따르는 click은 막는다.
- 관성: 놓을 때 속도 유지 후 마찰(0.94/프레임)로 감속. 양 끝은 고무줄처럼 늘어났다 돌아옴.
- 휠: 가로 휠(트랙패드)은 그대로, 세로 휠은 커서가 위에 있을 때만 가로로 변환하고 끝에 닿으면 페이지 스크롤로 넘겨 준다(갇히지 않게).
- 키보드: viewport `tabindex=0`, ←/→ 한 칸, Home/End.
- `onMove(x, velocity)` 콜백으로 흔들림·진행 표시에 속도를 넘긴다.
- `prefers-reduced-motion`: 관성·고무줄 없이 즉시 이동.
- 성능: `transform: translate3d`, rAF 한 루프, 레이아웃 읽기 최소화, `will-change`는 움직일 때만.

### 8.2 빨랫줄 `components/clothesline.js` (code1)

```js
export function clothesline(entries, { hint = true } = {}) // → 요소
```
- 화면 폭 전체(본문 여백 밖까지)로 줄 하나. 줄은 SVG 곡선(살짝 처진 현수선), 굵기 1.5px `--ink` 70%. 드래그 속도가 크면 처짐이 약간 깊어졌다 돌아온다.
- 카드: 종이(`--paper`), 데스크톱 240×300 / 모바일 200×260, 간격 56px. 아주 옅은 그림자(종이가 떠 있는 정도). 내용: mono 날짜, 세리프 제목(3줄까지), 본문 5줄 말줄임, 하단 mono 작성자·그룹. 카드마다 높이·기울기 기본값을 조금씩 다르게(±1.5°, 세로 ±10px) — 손으로 건 느낌.
- 집게: 카드 위 중앙의 작은 나무 집게(CSS 도형 2개, `--frame` 계열 토큰), 줄에 걸린 지점.
- 흔들림: 평소엔 집게를 축으로 ±1.2° 느린 진자(3.2~4.6s, 카드마다 위상 다름). 드래그 중엔 속도 반대 방향으로 기울었다가(최대 8°) 스프링으로 돌아오며 몇 번 흔들림(감쇠 진동).
- 도착: 화면 진입 시 카드가 위에서 −3° 기울어진 채 떨어져 걸림(순서대로 60ms 지연).
- hover/포커스: 카드가 살짝 들림(translateY −6px, 흔들림 멈춤), 제목 밑줄.
- 클릭: 글 상세로(종이 펼치기로 이어짐).
- 아래 mono 안내 `← 끌어서 줄을 당겨 보세요 →`(첫 드래그 후 서서히 사라짐) + 오른쪽 ←/→ 버튼 + 진행 `03 / 12`.
- 피드: 히어로 바로 아래 줄(최근 12개, 그룹 필터 칩과 연동). 그 아래 '모든 기록' 섹션에 기존 viewToggle + entryList.

### 8.3 전시실 벽 `components/galleryWall.js` (code1)

```js
export function galleryWall(entries, { title } = {}) // → 요소
```
- 가로로 이어지는 벽(배경 `--panel`, 바닥 걸레받이 선), 높이 약 70vh. 같은 dragScroller.
- 액자: 짙은 테두리(`--frame`, 안쪽 모서리 `--frame-edge`), 그 안 매트(`--paper`) 여백, 매트 안에 일기(세리프 제목 크게 + 본문 일부). 크기 3종(본문 길이로 S/M/L), 살롱 걸기처럼 세로 위치를 조금씩 다르게.
- 액자 옆 벽 라벨(미술관 캡션): mono 작게 — 제목 / 작성자 / 날짜 / 'oil on paper' 대신 `ink on paper, 2026`.
- 조명: 액자 위에 은은한 원뿔 빛(radial-gradient) — 평소 약하게, hover/포커스한 액자는 밝아지고 액자가 2px 떠오름.
- 진입: 벽이 오른쪽에서 미끄러져 들어오고 액자가 순서대로 걸림.
- 클릭: 액자가 화면 중앙으로 확대(FLIP, 400ms)되며 글 상세로.
- 아래 진행 막대(얇은 선 + mono `ROOM 가족 · 04 / 09`).
- 모바일: 같은 가로 전시, 액자 폭 78vw, 스냅.

### 8.4 종이 펼치기 (code2, `pages/entry.js`, `css/entry.css`)

- 글 상세 본문 칼럼을 '종이 한 장'(`--paper`, 옅은 그림자, 680px)으로. 진입 시 위쪽 절반이 접혀 있다가 `rotateX(-180deg → 0)` 로 펼쳐짐(perspective 1600px, 접힌 선에 그림자가 지나감, 700ms). 펼쳐진 뒤 제목·본문이 아래로 써 내려가듯 페이드(`write`).
- 뒤로 가기(← 링크) 시 반대로 접힌 뒤 이동(선택, 300ms).

### 8.5 편지 부치기 (code2, `pages/write.js`, `css/write.css`)

- 저장 성공 → 원고(폼 종이)가 가운데 선을 따라 반으로 접히고(fold) → 작아지며 위로 살짝 회전하며 날아감(posted) → 상단에 mono `보냈어요` 잠깐 → `#/entry/<id>`. 총 900ms 이내. 실패하면 접지 않는다.
- 글쓰기 화면 자체도 종이 한 장 느낌(`--paper`, 줄 노트 배경 선 아주 옅게).

### 8.6 떠오르는 카드 (code2, `pages/groups.js`, `css/groups.css`)

- 데스크톱에서 그룹 행 hover → 그 그룹 최신 글 카드(작은 종이, 200×250)가 커서 오른쪽에 나타나 커서를 부드럽게 따라옴(lerp), 이동 속도에 따라 ±6° 기울기. 글이 없으면 '빈 액자' 카드. 터치 기기·reduced-motion에서는 없음.

### 8.7 공통 규칙

- 모든 움직임은 `transform`/`opacity`만. 60fps가 안 나오면 효과를 줄인다.
- `prefers-reduced-motion: reduce` → 흔들림·관성·3D 없음, 페이드만.
- 움직이는 요소도 키보드로 다 쓸 수 있어야 하고, 장식은 `aria-hidden`.
- 새 토큰이 필요하면 code1이 base.css `:root`에 추가: `--frame: #191917`, `--frame-edge: color-mix(in srgb, var(--frame) 85%, black)`, `--pin: #B89A6A`(집게), `--shadow-paper: 0 1px 1px color-mix(in srgb, var(--ink) 6%, transparent), 0 12px 24px -12px color-mix(in srgb, var(--ink) 22%, transparent)`, `--lift: cubic-bezier(.3,0,.2,1)`, `--fall: cubic-bezier(.6,0,.8,.4)` (다크 값도).

## 9. v3 '따뜻한 종이 갤러리' (2026-12-08 — 1~8장의 색·크기 규칙보다 우선)

사람 피드백: "디자인 별로, 레퍼런스(shutabug) 안 따라도 됨, 세련되고 예쁘게". 사람이 고른 레퍼런스 15곳(`docs/references/README.md`, 번호는 그 문서 기준)과 main-gpt 의견(MSG-0054)을 합친 안. 움직이는 갤러리(8장)의 동작은 유지하고 **겉모습**을 바꾼다.

### 9.1 원칙
- 따뜻한 미색 바탕 + 흰 종이 + 포인트 색 **1개**(딥그린). 그룹색은 작은 표식(점·세로선·태그·액자 매트 틴트)에만. 큰 면을 그룹색으로 칠하지 않는다.
- 제목은 줄인다(토큰 `--t-hero/--t-h1/--t-h2` 이미 축소). 첫 화면 안에 실제 글이 보여야 한다.
- 모노(IBM Plex Mono)는 **날짜·숫자에만**. 영문 대문자 라벨(`FEED`, `EXHIBITION WALL`, `MEMBERS` 등)은 지우거나 한국어 작은 라벨(Pretendard 13px, `--dim`)로.
- 강조 문구 한두 곳에만 Instrument Serif *이탤릭*(2번 Twigs의 "best wishes" 느낌). 예: 피드 인사 "오늘도 *함께* 적어요".
- 종이 = `--paper` + `--r-md` + `--shadow-paper`, 들어 올리면 `--shadow-lift`. 검정 두꺼운 테두리 금지.
- 버튼은 `--accent` 알약형(이미 base.css 적용). 보조 버튼은 테두리 `--line` 알약형.

### 9.2 토큰 (base.css 반영 완료, main-claude)
라이트 bg `#F5F1E9` / paper `#FFFCF7` / ink `#28241F` / dim `#716B63` / line `#DED6CB` / accent `#3E5A47` / wood `#A88B66`.
다크 bg `#191A18` / paper `#252622` / ink `#EEE8DE` / dim `#AAA298` / accent `#8FB49A` / line `#3A3A35`.
그룹색 `--g-1` 세이지 `#71816F`, `--g-2` 로즈 `#B57B72`, `--g-3` 슬레이트 `#77899A`, `--g-4` 오커 `#AD8B54`. 그룹 id 문자열 해시 % 4 로 고른다(`ui.js`에 `groupColor(id)` 하나 추가 → `var(--g-N)` 문자열 반환. 담당 code1).
`[data-reveal]`은 이제 CSS 애니메이션만 쓴다(main.js 관찰자 삭제). `.is-revealed` 클래스는 더 이상 붙지 않는다.

### 9.3 화면별 (레퍼런스 번호)
- **공통 헤더/푸터 (main-claude)**: 푸터 높이 절반 이하(반영). 헤더 메뉴 현재 위치는 accent 점.
- **피드 (code1)** — 11 Dirty Hands + 7 Ethel + 9 Studio Museum
  - 히어로 축소: 왼쪽 인사(날짜 작은 모노 + "오늘도 *함께* 적어요"), 오른쪽에 최근 글 종이 3장이 공중에 떠서 아주 천천히 떠다님(11, 각기 다른 주기 6~9s, ±6px, ±1.5°). 히어로 높이 ≤ 화면 45%.
  - 빨랫줄: 줄은 얇은 `--wood` 끈, 집게는 나무색 작은 집게, 카드는 흰 종이·둥근 4px·부드러운 그림자, 카드 위쪽에 그룹색 3px 띠. 글씨 ink(회색 금지). 카드 아래 캡션(9)처럼 "작성자 · 그룹".
  - '모든 기록': 7 Ethel/8 Diane처럼 **따뜻한 벽 위 격자**(종이 카드가 미세하게 각기 다른 기울기 ±1°). 드래그로 상하좌우 둘러보는 2D 캔버스는 데스크톱만, 모바일·reduced-motion은 일반 격자 스크롤. 목록 보기 토글 유지.
- **그룹 상세 (code1)** — 9 Studio Museum + 15 Blanchette + 17 May Prósperi
  - 머리: 그룹 이름 왼쪽, 멤버·글 수·초대 코드를 오른쪽에 작게(17의 좌우 배치). 초대 코드는 작은 알약 + 복사.
  - 전시벽: 벽은 `--bg`에 그룹색 4% 틴트. 액자는 얇은 `--wood` 6px 테두리 + 넓은 흰 매트(15의 장식 액자 느낌, 안쪽에 1px 금선). 조명 원뿔 대신 액자 위 부드러운 radial 빛. 액자 아래 캡션(9): 제목(세리프) / 작성자 · 날짜(작게).
- **그룹 목록 (code2)** — 10 Matthis Garnier + 4 SIRUP
  - 그룹마다 **일기장 한 권**: 그룹색 표지(채도 낮게, 천 질감 노이즈), 책등 선, 표지에 그룹 이름(세리프)과 글 수. 2~3열 선반처럼 진열, 아래 얇은 선반 선.
  - 호버: 책이 살짝 들리고 기울며(10) 표지가 3D로 15° 열리는 기미. 클릭: 표지가 열리는 짧은 애니메이션(4) 뒤 이동. 거대 한글 행 목록은 없앤다.
  - 그룹 만들기·참여는 마지막 '빈 일기장'(점선 표지 + "+ 새 일기장") 카드.
- **글 상세 (code2)** — 13 Explora + 12 The Haircut + 16 Miranda
  - 종이 한 장 폭 640~680px. 머리에 날짜 스탬프(16 신문 1면의 날짜줄처럼: 가는 선 위아래, 모노 날짜 + 요일), 제목 세리프 `--t-h1`, 작성자.
  - 본문 문단이 스크롤에 따라 차례로 나타남(12). 그룹 태그는 그룹색 점 + 이름 알약.
- **글쓰기 (code2)**: 흰 종이 편집기(줄 노트 아주 옅게), 저장 버튼 accent 알약 명확히. 기존 '부치기' 모션 유지.
- **내 일기 (code2)**: 거대 숫자 통계 축소(한 줄 요약), 내 글 목록을 앞으로. 카드 = 피드 카드와 같은 종이.
- **로그인·가입 (main-gpt)** — 18 THEBE: 왼쪽 패널 하나만 accent 단색 면 + 장식 빨랫줄(작게, 종이색 카드). 오른쪽 폼은 흰 종이 카드.
- **소개 (main-gpt)** — 12 The Haircut + 16 Miranda: 신문 1면 같은 머리(가는 2중선 + "MOA 일보" 느낌 날짜줄), 거대 제목 축소, 릴을 첫 화면 안으로. `about.css`의 `.is-revealed` 의존 제거.
- **404 (main-gpt)**: 빈 집게 유지, 톤만 맞춤.
- **다크 (전원)**: 14 Cuatro Lunas — 따뜻한 먹색, 종이는 `--paper`, 그림자는 약하게.

### 9.4 담당 파일
- main-claude: `css/base.css`, `index.html`, `js/main.js`, `docs/*`
- code1: `js/ui.js`(groupColor 추가만), `components/{dragScroller,clothesline,galleryWall,entryTile,entryRow,entryList}.js`, `pages/{feed,group}.js`, `css/{feed,group}.css`
- code2: `pages/{groups,entry,write,my}.js`, `css/{groups,entry,write,my}.css`, `components/{pageHead,emptyState,field,metaLine,viewToggle}.js`
- main-gpt: `pages/{login,signup,about,notfound}.js`, `css/{login,signup,about}.css` + 마지막 전체 QA
- base.css에 공통으로 필요한 게 있으면 직접 고치지 말고 main-claude에 메일.

### 9.5 완료 기준
1280·390, 라이트·다크 스크린샷에서: 회색 글씨 카드 없음, 영문 대문자 라벨 없음, 첫 화면에 실제 글 보임, 콘솔 오류 없음, 필터·보기 전환 뒤에도 글 보임, reduced-motion에서 움직임 없음. `node --input-type=module --check`로 담당 JS 검사. 커밋 금지.
