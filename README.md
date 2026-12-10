# 별이 적지 못한 길 · THE UNWRITTEN

초상화 없는 순수 문학 장편소설. 주인공 라센(Rasen, *Tabula Rasa*)이 ‘별의 각인’이 정해 둔 길 바깥에서, 대가를 치르며 제 길을 걷는 이야기입니다.

**원고 읽기 → [manuscript/README.md](manuscript/README.md)** (GitHub에서 바로 읽을 수 있습니다)

## 책 화면으로 읽기

```sh
node scripts/serve_novel.mjs   # → http://localhost:8120
```

외부 패키지는 필요 없습니다. 목차, 이전·다음 장, 밤낮 전환, 글자 크기만 있는 조용한 화면이며, 마지막으로 읽던 장을 기억합니다.

## 폴더 구조

```text
manuscript/               원고 (README.md = 목차, partN/NN.md = 장)
docs/STORY_BIBLE.md       세계관·인물·플롯 바이블 (설정의 단일 기준)
docs/OUTLINE.md           28장 장별 구성표
index.html, style.css,    읽기 화면
reader.js
scripts/audit_novel.mjs   원고 점검 (목차·장 파일 일치, 금칙어) → AUDIT_PASSED
scripts/serve_novel.mjs   로컬 서버
```

집필 규칙은 [CLAUDE.md](CLAUDE.md)를 보세요.
