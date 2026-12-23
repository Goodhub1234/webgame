# 진행 기록 (b_progress.md)

## 목표
- `docs/b_plan.md` 및 `docs/b_spec.md` 명세에 따른 교육용 웹 블랙잭 구현

## 2026-12-23
- [x] `docs/b_spec.md` 상태 머신·데이터 스키마·배당 공식 반영
- [x] HTML 구조 작성 (`games/blackjack/index.html`)
- [x] PC/모바일 반응형 CSS 작성 (`games/blackjack/style.css`)
- [x] 덱 셔플, Soft/Hard 점수 계산, 인슈어런스, 더블 다운, 딜러 S17 자동 드로우, `localStorage` 저장 구현 (`games/blackjack/script.js`)
- [ ] 브라우저 실기 테스트 (`docs/b_spec.md` 7장 QA 체크리스트)

## 변경 파일
- `games/blackjack/index.html`
- `games/blackjack/style.css`
- `games/blackjack/script.js` (최대 베팅 상한 `500` 해제 및 보유 잔고 전액 베팅 허용)
- `docs/b_progress.md`

## 테스트 결과
- 자동화 CLI 검증: 미실행 (`node` 미설치 환경)
- 브라우저 수동 테스트: 미실행

## 다음 작업
- 브라우저에서 `games/blackjack/index.html`을 열어 `docs/b_spec.md` 7장 QA 체크리스트(52장 덱, 13장 미만 자동 리셔플, 다중 A 전환, 인슈어런스 Peek, 버스트 즉시 패배, 양측 블랙잭 Push, `localStorage` 복원, 360px/768px 이상 레이아웃) 확인
