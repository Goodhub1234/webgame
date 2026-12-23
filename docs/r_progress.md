# 가위바위보 (RPS) 진행 상황

## 목표
- `docs/r_plan.md` 및 `docs/r_spec.md` 명세에 따라 캠퍼스 가위바위보 웹 게임 구현

## 할 일 목록
- [x] HTML 기본 구조 작성 (`games/rps/index.html`)
- [x] CSS 스타일링 및 반응형 적용 (`games/rps/style.css`)
- [x] JavaScript 게임 로직 구현 (`games/rps/script.js`)
- [ ] 브라우저 실기 테스트 및 마무리

## 변경 파일
- `games/rps/index.html` (선택 버튼 그림 영역 및 접근성 라벨 적용)
- `games/rps/style.css` (`다음 라운드` 노란색, `재시작` 빨간색 버튼, SVG 그림 크기 스타일 적용)
- `games/rps/script.js` (귀여운 햄스터 이모지 스타일 SVG 가위·바위·보 그림 적용)
- `docs/r_progress.md`

## 테스트 결과
- 자동화 CLI 검증: 미실행 (`node` 미설치 환경)
- 브라우저 수동 테스트: 미실행 (`docs/r_spec.md` 6장 체크리스트 기준 확인 필요)

## 다음 작업
- 브라우저에서 `games/rps/index.html`을 열어 `docs/r_spec.md` 체크리스트(R01~R09) 검증
