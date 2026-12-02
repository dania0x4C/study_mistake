---
name: variants
description: 실제 오답 문제와 출제 패턴, 사용자의 실수 기록을 근거로 규칙에 맞는 변형 문제를 만든다. "변형 문제 만들어줘"
---

**`docs/VARIANT_RULES.md` 전체를 먼저 읽고 그대로 따른다.**

1. 대상: 사용자가 지정한 문제/과목/패턴, 없으면 `pnpm gong variant-candidates`에서 오답률이 높은 순으로 최대 5개.
2. 원본마다 패턴 파일(`data/patterns/<pattern>.md`)과 `pnpm gong profile <원본id>`를 읽는다. 패턴이 없으면 먼저 분석한다.
3. 변형 축 1~2개를 바꿔서 작성한다. 오답 선지 중 최소 1개는 사용자의 실제 실수를 겨냥한다.
4. 계산·코드 문제는 `node -e` 등으로 실제 계산해서 정답과 각 오답 선지 값을 검증한다.
5. 해설에는 정답 근거, 선지별로 틀린 이유, 원본과 달라진 점을 넣는다. frontmatter는 `aiGenerated: true`, `variantOf`, `pattern`, `source: AI 변형 (원본 <id>)`.
6. 패턴 파일의 "관련 문제"에 변형 id를 추가하고 `pnpm gong validate`를 실행한다.
7. 만든 변형마다 무엇을 바꿨는지 한 줄씩 알린다.
