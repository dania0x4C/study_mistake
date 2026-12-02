---
name: analyze
description: 아직 출제 패턴이 없는 실제 문제를 분석해서 data/patterns/에 패턴 카드를 만들거나 갱신한다. "패턴 분석해줘"
---

`docs/VARIANT_RULES.md` 1장을 먼저 읽고 따른다.

1. `pnpm gong unanalyzed`로 대상을 보고, `pnpm gong patterns`로 기존 패턴을 확인한다.
2. 문제마다 같은 패턴이 이미 있는지 판단한다. 있으면 그 파일을 갱신(관련 문제, 함정 구성, 변형 축, updatedAt)하고, 없으면 새로 만든다. 패턴 범위는 규칙 문서의 "적당함" 예시 수준으로 잡는다.
3. `pnpm gong profile <id>`로 사용자 실수(고른 오답, 헷갈린 선지, 이유, 메모)를 보고 패턴의 "내 약점"에 근거와 함께 적는다.
4. 문제 frontmatter에 `pattern: <id>`를 추가하고 `pnpm gong validate`를 실행한다.
5. 새로 만든 패턴과 갱신한 패턴, 눈에 띄는 약점을 짧게 알린다.
