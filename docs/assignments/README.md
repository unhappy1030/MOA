# 과제 진행 표

한 파일은 한 번에 한 사람만 맡습니다. 과제를 보내기 전에 아래 표에서 같은 파일이 진행 중인지 확인하세요.

| # | 과제 | 실제 앱에 반영될 파일 | 담당 | 상태 |
|---|---|---|---|---|
| 01 | [글쓰기 + 버튼](01-write-button/명세서.md) | `web/index.html`, `web/js/main.js` | 강주아 | 반영 완료 |
| 02 | [초대 코드 작게 + 복사](02-invite-code/명세서.md) | `web/js/pages/group.js` | 강주아 | 반영 완료 |
| 03 | [작성자·시각 줄바꿈](03-meta-lines/명세서.md) | `web/js/ui.js` | 강주아 | 반영 완료 |
| 04 | [일기 이모티콘 (옵션)](04-emoji/명세서.md) | `web/js/pages/my.js`, `web/js/api/entries.js` + DB | 강주아 | 반영 완료 |
| 05 | [내 일기 수정하기](05-edit-entry/명세서.md) | `web/js/pages/my.js`, `web/js/api/entries.js` + DB | 김예은 | 반영 완료 |
| 06 | [색감 테마 바꾸기](06-theme/명세서.md) | `web/js/main.js`, `web/css/base.css` | 김예은 | 반영 완료 |
| 07 | [일기 미리보기](07-preview/명세서.md) | `web/js/pages/group.js` | 김예은 | 반영 완료 |

담당 A = 강주아, B = 김예은. 과제별 수행 기록은 [docs/reports](../reports/)에 있습니다.

상태: 준비 중 → 준비 완료 → 진행 중 → 검토 중 → 반영 완료

과제마다 폴더 `NN-이름/`을 만듭니다. 안에는 `명세서.md`([TEMPLATE.md](TEMPLATE.md) 복사)와 혼자 실행되는 연습용 미니 페이지(가짜 데이터, 로그인·DB 없음)를 둡니다.
팀원에게는 과제 폴더를 통째로 압축해서 보내고, 팀원은 `index.html`을 Live Server로 열어 `task.js`의 함수를 작성합니다.
완성된 `task.js`를 받으면 main이 실제 앱(`web/`)에 옮깁니다.
