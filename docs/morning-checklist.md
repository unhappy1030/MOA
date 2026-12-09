# 아침에 할 일 (2026-12-10)

## 1. Supabase SQL 실행 (5분)

1. Supabase 대시보드 → 프로젝트 → **SQL Editor** → New query.
2. `supabase/migrations/003_features.sql` 내용을 전부 붙여넣고 **Run**.
3. "Success. No rows returned"가 나오면 끝이에요. 다시 실행해도 안전해요.

이 SQL이 만드는 것:

| 대상 | 기능 |
|---|---|
| `entries.photo_path`, `open_at`, `question_id` 컬럼 | 사진, 타임캡슐 공개일, 오늘의 질문 번호 |
| `comments`, `stamps` 테이블 + RPC | 댓글, '읽었어요' 도장 |
| `create_entry_v2`, `list_sealed_entries` RPC | 사진·공개일을 포함한 저장, 봉인된 편지 목록 |
| `entry-photos` 저장소(비공개, 2MB) | 사진 첨부 |
| `entries_read` 정책 교체 | 타임캡슐 글은 공개일 전까지 작성자만 읽음 |

SQL을 실행하기 전에도 사이트는 정상으로 동작해요. 사진, 타임캡슐, 댓글·도장만 "곧 열려요"라고 나와요.

## 2. 실행 뒤 확인 (localhost:5501, 실제 로그인)

- [ ] 글쓰기에서 사진 한 장을 넣고 저장 → 글 상세, 피드 카드, 그룹 액자에 사진이 보이는지
- [ ] 글쓰기에서 타임캡슐(내일 날짜)로 저장 → 다른 계정의 피드에 '봉인된 편지'로 보이고, 내 글 상세에 공개일 띠가 있는지
- [ ] 글 상세에서 '읽었어요' 도장과 댓글 남기기·삭제
- [ ] 오늘의 질문 → '이 질문으로 쓰기' → 저장
- [ ] 내 글에서 이모티콘 고르기, 수정하기 (과제 04·05)
- [ ] 상단 바 색 점으로 파스텔 테마 바꾸기 (과제 06)

## 3. 커밋·배포

아직 커밋하지 않았어요. 확인 후 "커밋하고 push해줘"라고 하면 정리해서 올릴게요.

- 커밋 대상: `web/`, `docs/`(아래 제외), `supabase/migrations/003_features.sql`
- 제외: `docs/task/`(제출 zip), `docs/MOA_feature_requests.md`

## 4. 발표자료

`docs/presentation.md`에 링크가 있어요. 공유는 페이지의 Share 메뉴에서 하세요.
