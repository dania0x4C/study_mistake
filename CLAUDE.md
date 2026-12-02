@AGENTS.md

# 오답노트 — Claude Code 작업 규칙

공기업(NCS + 전산 전공) 대비 오답노트. 전체 계획은 `PLAN.md`. 사용자와는 한국어로 대화한다.
**핵심 원칙: 실제로 틀린 문제에서 출제 패턴을 배우고, 그 패턴과 사용자의 실수를 근거로 해설·변형 문제·리포트를 만든다.**

## 데이터 위치

| 경로 | 내용 | 누가 씀 |
|---|---|---|
| `data/problems/<id>.md` | 문제 1개 = 파일 1개 | 앱, Claude |
| `data/images/` | 문제 이미지 (`/api/images/<파일명>`으로 서빙) | 앱, Claude |
| `data/patterns/<pattern-id>.md` | 출제 패턴 카드 (Claude가 쌓는 학습 결과) | Claude |
| `data/reports/<YYYY-MM-DD>-<slug>.md` | 약점 리포트 (사용자가 파일로 원할 때만) | Claude |
| `data/reasons.json` | 오답 이유 목록 (앱의 퀴즈·등록 화면에서 추가, 이름 변경·숨김은 Claude에게 요청) | 앱, Claude |
| `data/study.db` | 재풀이 기록 (SQLite `attempts` 테이블) | 앱 (Claude는 읽기만) |
| `inbox/<YYYYMMDD-HHMMSS>/` | 등록 대기 (앱 "빠른 등록": `memo.md` + 이미지). 처리 후 `inbox/done/`으로 이동 | 앱 → Claude |
| `docs/VARIANT_RULES.md` | **패턴 분석·변형 문제 규칙 (반드시 따름)** | Claude |

**학습 데이터(`data/problems`, `data/patterns`, `data/images`, `data/reports`, `data/study.db`, `inbox/`)는 `.gitignore` 대상이다. 시판 문제 원문이 들어 있으므로 절대 커밋하지 않는다 (`git add -f` 금지). README·스크린샷에는 직접 만든 예시 문제만 쓴다.**

분류 상수(과목·유형·시간 구간)는 `src/lib/constants.ts`, 스키마는 `src/lib/schema.ts`가 기준이다. 오답 이유 id는 `pnpm gong categories`로 확인한다.

## CLI (`pnpm gong <명령>`)

| 명령 | 용도 |
|---|---|
| `validate` | 파일 형식·오답 이유·패턴·변형 규칙 검사. **파일을 만들거나 고친 뒤 항상 실행** |
| `next-id <과목>` | 새 문제 id 발급 |
| `list [과목]` | 문제 목록, 패턴, 복습 상태 |
| `unanalyzed` | 패턴 분석이 안 된 실제 문제 |
| `patterns` | 패턴 목록과 패턴별 오답률 |
| `profile <id>` | 한 문제의 오답 프로필 (고른 답, 헷갈린 선지, 이유, 시간) |
| `variant-candidates` | 변형 문제 후보 |
| `stats` | 전체 통계 (과목별, 오답 이유, NCS 시간 구간, 헷갈린 선지) |

## 문제 파일 형식

```markdown
---
id: os-0003                # <과목id>-<4자리 번호>
category: os               # constants.ts의 CATEGORIES id
kind: general              # general | code | calc | data
format: choice             # choice | short
choices:                   # format이 choice일 때만
  - FIFO
  - LRU
answer: 2                  # choice: 1부터 시작하는 번호 (복수정답은 [1, 3]) / short: 문자열
source: 2024 한국전력공사 기출   # 출처 (모르면 생략, 지어내지 않음)
tags: [페이지교체]
pattern: os-page-replacement-property   # 출제 패턴 id (분석 후)
aiGenerated: false         # Claude가 만든 변형 문제면 true
variantOf: os-0001         # 변형 문제일 때 원본 id
createdAt: 2026-12-02
initial:                   # 처음 틀렸을 때 기록 (모르면 생략)
  myAnswer: 1              # 고른 답 (정답이 하나인 문제는 하나만)
  confusedWith: [3]        # 고른 답과 별개로 헷갈렸던 선지
  timeSec: 95
  confidence: unsure       # sure | unsure (헷갈린 선지가 있으면 unsure). 생략 가능
  reason: concept          # data/reasons.json의 id
  memo: Belady 이상현상이랑 헷갈림
---

## 문제

문제 본문 (Markdown, 코드블록·표·이미지 가능)

## 해설

풀이와 해설
```

- 본문은 반드시 `## 문제`와 `## 해설` 두 섹션을 쓴다.
- **해설 형식** (사용자 요청 — 시험장에서 쓸 지름길이 우선):
  1. 첫 줄 `정답은 ③ ….`
  2. `### ⚡ 빠른 풀이` — 첫 줄은 `**목표 N초 — 핵심 요령**`, 다음에 빈 줄. 선지 소거·차액법·역산·어림·대입 등 **실전에서 가장 빠른 방법**. 확인 안 해도 되는 보기·선지는 "볼 필요 없음"이라고 명시한다. 지름길은 실제로 계산해서 정답이 나오는지 검증한다.
  3. `### 정석 풀이` — 근거, 선지별로 틀린 이유, 사용자가 고른 답·메모에 대한 짚기
  4. 마지막에 `>` 한 줄 팁 (다음에 같은 유형을 빨리 푸는 요령)
- 이미지는 `data/images/<id>-<n>.png`로 저장하고 본문에 `![](/api/images/<id>-<n>.png)`로 넣는다.

## 채점 규칙 (앱에 구현됨)

- **NCS는 3분(180초)을 넘기면 답이 맞아도 오답**으로 기록한다.
- 퀴즈 제출은 버튼 하나. 헷갈림 표시가 있으면 `unsure`, 없으면 `sure`로 기록하고, 복습 단계는 `sure`로 맞혔을 때만 올라간다.
- 오답률은 재풀이 기록만으로 계산한다 (`initial` 제외).

## 작업 흐름

### 문제 등록 ("inbox 처리해", "이 문제 추가해줘") — `/inbox`
사용자는 스크린샷과 메모만 준다. **과목 분류·정답·해설·`initial` 기록·출제 패턴은 Claude가 정한다.** 세부 절차는 `.claude/skills/inbox/SKILL.md`.
- 원문은 그대로 옮기고, 정답이 불확실하면 `> ⚠️ 정답 검증 필요`를 적고 알린다.
- 메모의 "넣어줘"라고 한 용어·해설 방향은 반드시 반영한다.
- 처리한 inbox 항목은 `inbox/done/`으로 옮긴다 (지우지 않음).

### 출제 패턴 분석 ("패턴 분석해줘") — `/analyze`
`pnpm gong unanalyzed`의 문제들을 `docs/VARIANT_RULES.md` 1장에 따라 분석한다.
기존 패턴과 맞으면 그 파일을 갱신하고, 없으면 새로 만든다. 문제에 `pattern`을 붙이고 `pnpm gong profile <id>`로 본 사용자 실수를 패턴의 "내 약점"에 반영한다.

### 해설 수정·정답 확인 ("os-0001 해설 고쳐줘", "정답 맞는지 확인해줘")
문제 파일과 `pnpm gong profile <id>`를 읽고 고친다. 정답 확인은 근거(교재 정의, 표준 문서, 계산)를 찾아 해설에 출처와 함께 적고, 정답이 바뀌면 반드시 사용자에게 알린다.

### 변형 문제 ("변형 문제 만들어줘") — `/variants`
`pnpm gong variant-candidates`에서 고르고 **`docs/VARIANT_RULES.md`를 반드시 따른다.** 핵심만 요약하면:
- 원본은 실제 문제만 쓰고, 원본 하나당 변형은 최대 3개
- 오답 선지는 사용자의 실제 실수(`profile`)로 만들고, 계산·코드 문제는 실행해서 정답을 검증
- 출처는 지어내지 않고 `source: AI 변형 (원본 <id>)`로 적음

### 약점 분석·리포트 ("약점 분석해줘", "이번 주 리포트") — `/report`
`pnpm gong stats`, `patterns`, 약한 문제들의 `profile`을 보고 **대화로** 답한다. 파일로 원하면 `data/reports/<날짜>-<slug>.md`.
구성: 요약 숫자 → 약점 TOP 3 (패턴 단위, 근거 기록 인용) → 반복되는 오답 이유·헷갈린 선지 → 다음 주 할 일(구체적인 개념·문제 id) → 변형 문제 제안.

### 오답 이유 관리
추가는 앱에서 바로 된다. 이름 변경·숨김·순서는 사용자가 요청하면 `data/reasons.json`을 직접 고친다. 지우지 말고 `"hidden": true`로 숨긴다 (기록 보존). 새로 추가할 때 id는 `custom-N`.

## 개발 메모

- Next.js 16. `cacheComponents`는 **꺼 둠**: 로컬 파일/DB를 요청마다 새로 읽어야 하므로 루트 레이아웃에 `dynamic = 'force-dynamic'`을 둔다.
- 퀴즈 도중 호출되는 서버 액션(`recordAttemptAction`, `addReasonAction`)은 revalidate 하지 않는다 (무작위 출제가 다시 섞여 진행 상태가 초기화됨).
- better-sqlite3는 Node 20 호환을 위해 12.x로 고정 (13.x는 Node 22 이상 필요).
- 출제 스케줄러: `src/lib/scheduler.ts` (오늘의 믹스), 복습 간격: `src/lib/srs.ts`.
- `_archive/`: 정리하면서 빼 둔 옛 기능(AI 노트 화면, 설정 화면, 요청 폼). 빌드·린트 대상 아님.
- 서버 전용 데이터 로직은 `src/lib/`, 화면은 `src/app/`, 공용 UI는 `src/components/`.
