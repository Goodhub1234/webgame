# 1대1 대전 테트리스 개발 진행 현황 (`t_progress.md`)

## 1. 프로젝트 현황 요약

* **현재 단계:** 프로토타입 구현 완료 (브라우저 실기 테스트 대기)
* **진행률:** 85%
* **다음 목표:** 브라우저에서 PC/모바일 실기 테스트 및 밸런스 확인

---

## 2. 변경 파일
- `games/tetris/index.html`
- `games/tetris/style.css`
- `games/tetris/script.js`
- `docs/t_progress.md`

## 3. 구현 완료 내역
- [x] `PlayerBoard` 22×10 그리드, 7-Bag 생성기, Hold, Next 3, 고스트 블록, SRS Wall Kick 회전, 하드 드롭
- [x] 1대1 대전 `GameManager`, 공격/상쇄(`garbageQueue`), Back-to-Back/콤보 보너스, 위험 경고 테두리, 팝업
- [x] 휴리스틱 AI (`AIController`): 0~100(10단위) 시작/플레이 중 실시간 난이도 선택 버튼 + 플레이어 점수(1,000점당 +5) 및 AI Top Out 시(난이도 +5 증가 후 AI 보드 초기화) 점진적 난이도 상승
- [x] PC(키보드 DAS/ARR, 대칭 레이아웃) & 모바일(터치 패드, 미니 AI 보드) 반응형 UI

## 4. 테스트 결과
- 자동화 CLI 검증: 미실행 (`node` 미설치 환경)
- 브라우저 수동 테스트: 미실행

## 5. 다음 작업
- 브라우저에서 `games/tetris/index.html`을 열어 `docs/t_spec.md` 7장 체크리스트 및 0~100 난이도 버튼·점수별 난이도 상승 동작 확인
