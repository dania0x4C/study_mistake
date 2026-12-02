# 오답노트 — 공기업 NCS · 전산 전공 대비

틀린 문제를 쌓아 두고, 다시 풀고, **왜 틀렸는지** 기록해서 약점을 줄이는 개인용 오답노트입니다.
문제 등록·해설 작성·출제 패턴 분석은 이 폴더에서 [Claude Code](https://claude.com/claude-code)에게 말로 요청합니다. 별도 API 키는 필요 없습니다.

![대시보드](docs/screenshots/dashboard.png)

---

## 주요 기능

| | |
|---|---|
| **빠른 등록** | 스크린샷을 붙여넣고 메모(고른 답, 헷갈린 선지, 걸린 시간, 넣고 싶은 해설)만 적으면, Claude Code가 과목 분류·정답·해설·출제 패턴까지 정리해 등록 |
| **문제 목록** | NCS / 전공 과목 체크박스 조합, 유형·오늘 복습 필터, 검색, 카드에서 정답 펼쳐보기 |
| **문제 상세** | 정답 · 해설 · 원본 스크린샷 · 내 오답 기록을 각각 가렸다가 보기 |
| **해설** | ⚡ **빠른 풀이**(목표 시간, 선지 소거·차액법·역산) → **정석 풀이** → 내가 고른 답 짚기 |
| **퀴즈** | 오늘의 믹스(복습 60 · 약점 25 · 무작위 15), 헷갈린 선지 표시, NCS 3분 초과 시 오답 처리 |
| **통계** | 과목별 오답률, 오답 이유 분포, NCS 풀이 시간 구간 |
| **렌더링** | 표, 수식(KaTeX), 코드 하이라이트, 이미지 |

<table>
  <tr>
    <td><img src="docs/screenshots/problems.png" alt="문제 목록" /></td>
    <td><img src="docs/screenshots/register.png" alt="빠른 등록" /></td>
  </tr>
  <tr>
    <td align="center">문제 목록 — 과목 체크박스, 정답 펼쳐보기</td>
    <td align="center">빠른 등록 — 스크린샷 + 메모</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/quiz-play.png" alt="퀴즈" /></td>
    <td><img src="docs/screenshots/quiz-result.png" alt="퀴즈 결과" /></td>
  </tr>
  <tr>
    <td align="center">퀴즈 — 시간 구간 표시, 헷갈림 표시</td>
    <td align="center">채점 — 오답 이유 기록 + 해설</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/detail.png" alt="해설" /></td>
    <td><img src="docs/screenshots/stats.png" alt="통계" /></td>
  </tr>
  <tr>
    <td align="center">해설 — 빠른 풀이 → 정석 풀이</td>
    <td align="center">통계 — 오답률 · 오답 이유 · 시간 구간</td>
  </tr>
</table>

---

## 시작하기

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

- Node.js 20 이상, pnpm
- 로컬 전용입니다. 데이터는 모두 이 폴더의 파일로 저장되어 서버를 꺼도 남습니다.

## 하루 사용 흐름

1. **틀린 문제 넣기** — 앱의 *문제 등록 → 빠른 등록*에 스크린샷과 메모를 넣는다
2. **정리 요청** — Claude Code에게 `inbox 처리해` (또는 대화창에 사진을 붙이고 `이 문제 추가해줘`)
3. **복습** — 대시보드의 *오늘 복습 시작* → 답을 고르고 제출, 틀리면 이유 기록
4. **점검** — Claude Code에게 `약점 분석해줘`, 필요하면 `ncs-math-0001 변형 문제 만들어줘`

## 채점 · 복습 규칙

- **제출 버튼은 하나**입니다. 헷갈리는 선지를 표시(`Shift + 숫자`)하면 '애매'로 기록됩니다.
- **NCS는 3분을 넘기면 답이 맞아도 오답**으로 처리합니다. 풀이 시간은 30초 / 1분 / 1분 30초 / 2분 / 2분 30초 / 3분 / 3분 초과 구간으로 기록됩니다.
- 헷갈림 없이 맞히면 복습 간격이 **1 → 3 → 7 → 14 → 30일**로 늘고 그다음 졸업합니다. 틀리면 처음으로 돌아갑니다.
- 오늘의 믹스는 오래 밀린 문제, 오답률이 높은 문제일수록 **잘 뽑히지만 확정은 아닌** 가중치 무작위 방식입니다. 그래서 복습이 한날에 몰리지 않고, 매번 출제 순서가 달라집니다.
- 오답률은 **다시 푼 기록만으로** 계산합니다. 처음 틀린 기록은 포함하지 않습니다.

## Claude Code 연동

| 말하기 | 하는 일 |
|---|---|
| `inbox 처리해` · `/inbox` | 빠른 등록 항목을 문제로 정리 (분류·정답 검증·해설·패턴) |
| `패턴 분석해줘` · `/analyze` | 실제 문제에서 출제 패턴(출제 의도·함정·변형 축·내 약점)을 뽑아 쌓기 |
| `변형 문제 만들어줘` · `/variants` | 패턴과 내 실수를 근거로 [규칙](docs/VARIANT_RULES.md)에 맞는 변형 문제 생성 |
| `약점 분석해줘` · `/report` | 오답률·오답 이유·시간 분포로 약점 TOP 3와 다음 학습 계획 |
| `ncs-res-0003 해설 고쳐줘` | 해설 수정 · 정답 확인 |

작업 규칙은 [CLAUDE.md](CLAUDE.md), 전체 설계는 [PLAN.md](PLAN.md)에 있습니다.

## 데이터 구조

```
data/
├── problems/<id>.md     # 문제 1개 = 파일 1개 (YAML frontmatter + Markdown 본문)
├── patterns/<id>.md     # 출제 패턴 카드 (Claude가 쌓는 학습 결과)
├── images/              # 문제 그림 · 원본 스크린샷
├── reasons.json         # 오답 이유 목록 (앱에서 직접 추가 가능)
└── study.db             # 풀이 기록 (SQLite)
inbox/                   # 빠른 등록 대기열 → 처리 후 inbox/done/
```

문제 id는 `<과목>-<번호>` 형식입니다 (예: `ncs-math-0001`, `os-0003`).

> **학습 데이터는 저장소에 올리지 않습니다.** `data/problems`, `data/patterns`, `data/images`, `data/study.db`, `inbox/`는 `.gitignore`에 들어 있어 내 컴퓨터에만 남습니다 (시판 문제 원문 보호). 백업은 이 폴더들을 클라우드 드라이브에 복사하거나, 데이터 전용 **비공개** 저장소를 따로 두세요. README의 화면은 예시 문제로 찍은 것입니다.

| 구분 | 과목 |
|---|---|
| NCS | 의사소통 · 수리 · 문제해결 · 자원관리 · 정보 |
| 전공 | 컴퓨터구조 · 운영체제 · 데이터베이스 · 네트워크 · 보안 · 자료구조 · 알고리즘 · 소프트웨어공학 · 빅데이터분석 · 최신기술 |

## CLI

```bash
pnpm gong validate             # 문제 파일 형식 검사
pnpm gong stats                # 과목별 오답률 · 오답 이유 · 시간 구간
pnpm gong list [과목]          # 문제 목록과 복습 상태
pnpm gong profile <id>         # 한 문제의 오답 기록 (고른 답 · 헷갈린 선지 · 시간)
pnpm gong patterns             # 출제 패턴 목록
pnpm gong next-id <과목>       # 새 문제 id
```

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · SQLite (better-sqlite3) · react-markdown + KaTeX

---

> 이 저장소에는 앱 코드만 있습니다. 문제 데이터는 개인 학습용으로 로컬에만 보관합니다.
