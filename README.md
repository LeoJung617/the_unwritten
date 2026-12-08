# 별이 적지 못한 길 · THE UNWRITTEN

초상화 없는 순수 문학 **인터랙티브 멀티버스 웹소설**. 주인공 라센(Rasen, *Tabula Rasa*)이 ‘별의 각인’이 정해 둔 길 바깥에서 스스로 감당하는 **다른 선택**을 고르며 걷는 이야기입니다.

- 5부 · 24장면 · 진짜 분기 5개 · 동등한 결말 4종
- 순수 HTML/CSS/JS, 외부 패키지 없음

## 바로 읽기

| 방법 | 명령 |
|---|---|
| 오프라인 | `index.html`을 브라우저로 열기 (Windows: `open_novel.bat`) |
| 로컬 서버 (PC·모바일) | `node scripts/serve_novel.mjs` → http://localhost:8120 |
| 무결성 검증 | `node scripts/audit_novel.mjs` → `AUDIT_PASSED` |

## 폴더 구조

```text
index.html, style.css, engine.js   리더(뷰어)와 분기 엔진
story/part1.js ~ part5.js          제1~5부 본문 (장면 노드 데이터)
docs/STORY_BIBLE.md                확정 세계관·인물·플롯 바이블 (v3)
HANDOFF.md                         이관 가이드 · 확정 규칙 · 노드 스키마
scripts/                           검증(audit) · 로컬 서버(serve)
qa_shots/                          화면 QA 기준 캡처
```

집필 규칙과 작업 방식은 [CLAUDE.md](CLAUDE.md)를 보세요.
