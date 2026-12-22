# 1대1 대전 테트리스 기술 명세서 (t_spec.md)

## 1. 시스템 아키텍처

* **기술 스택:** 순수 HTML5 Canvas, CSS3, Vanilla JavaScript (외부 프레임워크·React·백엔드 없음)
* **파일 구조:** `web-arcade/games/tetris/` (`index.html`, `style.css`, `script.js`)
* **패턴:** `PlayerBoard` 인스턴스 2개(`player`, `ai`)를 생성하고, 중앙 `GameManager`가 게임 루프와 공격/상쇄 이벤트를 중재합니다.

```text
+-------------------------------------------------------+
|                     GameManager                       |
|  (Game Loop, Timer, Garbage Router, Win/Loss Check)   |
+-------------------+---------------+-------------------+
                    |               |
         공격/상쇄 이벤트        공격/상쇄 이벤트
                    v               v
       +-----------------+     +-----------------+
       |   PlayerBoard   |     |   PlayerBoard   |
       |    (Human)      |     |      (AI)       |
       +--------+--------+     +--------+--------+
                ^                       ^
                |                       |
       +--------+--------+     +--------+--------+
       |  InputHandler   |     |   AIController  |
       | (PC Key/Mobile) |     | (Heuristic Bot) |
       +-----------------+     +-----------------+
```

---

## 2. 상태 머신 (Game State Machine)

게임은 항상 아래 5가지 상태 중 하나에 머무릅니다.

| 상태 코드 | 설명 | 활성화된 조작 |
| :--- | :--- | :--- |
| `TITLE` | 난이도 선택 및 게임 시작 대기 | 난이도(`Easy/Normal/Hard`), `[시작]`, `[홈]` |
| `COUNTDOWN` | 게임 시작 전 3초 카운트다운 (`3 → 2 → 1 → GO!`) | 조작 잠금 (`[홈]`만 허용) |
| `PLAYING` | 실시간 1대1 대전 진행 중 | 플레이어 키보드/터치 조작, `[일시정지]`, `[홈]` |
| `PAUSED` | 게임 루프 및 AI 타이머 일시 정지 | `[계속하기]`, `[다시 시작]`, `[홈]` |
| `GAME_OVER` | 어느 한쪽이 Top Out 되어 승패 확정 | `[리매치]`, `[난이도 선택]`, `[홈]` |

**상태 전이:** `TITLE` → `COUNTDOWN` → `PLAYING` ↔ `PAUSED` / `PLAYING` → `GAME_OVER` → `COUNTDOWN` 또는 `TITLE`

---

## 3. 데이터 구조 명세

### 3.1. 보드 상태 (`PlayerBoard`)

* `grid`: `number[22][10]` (`0`: 빈칸, `1~7`: 테트로미노 색상 ID, `8`: 방해 블록). 인덱스 `0~1`은 스폰 버퍼.
* `activePiece`: `{ type, x, y, rotation, matrix }`
* `holdPiece`: `string | null` (턴당 1회 교체 제한용 `canHold: boolean` 포함)
* `nextQueue`: `string[]` (7-Bag 생성기로 최소 7개 이상 유지)
* `garbageQueue`: `Array<{ lines: number, holeCol: number }>`
* `comboCount`: `number` (연속 줄 삭제 횟수)
* `isBackToBack`: `boolean` (직전 삭제가 테트리스였는지 여부)

### 3.2. 회전 시스템

* 표준 **SRS (Super Rotation System)** 간소화 버전 적용.
* 회전 시 벽이나 기존 블록과 충돌할 경우, 오프셋 테이블을 순회하며 빈 공간을 찾는 **Wall Kick** 로직 구현.

---

## 4. 방해 블록(공격/상쇄) 처리 알고리즘

블록 고정(`lockPiece()`) 시 다음 순서로 연산합니다.

1. **줄 삭제 검사:** 완성된 줄 수(`clearedLines`) 계산.
2. **공격력(`attackPower`) 산출:**
   * 기본 공격력: 1줄(0), 2줄(1), 3줄(2), 4줄(4)
   * Back-to-Back 보너스: 연속 4줄 삭제 시 $+1$
   * 콤보 보너스: `comboCount >= 2` 일 때 $\lfloor \text{comboCount} / 2 \rfloor$ (최대 +4)
3. **상쇄(Counter) 처리:**
   * `attackPower > 0`이고 내 `garbageQueue`에 대기 줄이 있으면 FIFO 방식으로 먼저 차감.
   * 잔여 `attackPower`가 있으면 상대방 `garbageQueue`에 `{ lines: remaining, holeCol: random(0, 9) }` 추가.
4. **방해 줄 적용:**
   * `clearedLines === 0`이고 `garbageQueue`가 비어있지 않으면 보드 하단에 방해 줄 추가 (1회 최대 8줄 제한, 초과분은 다음 턴 이월).

---

## 5. AI 컨트롤러 명세 (Heuristic AI)

새 블록 스폰 시 모든 착지 경우의 수(최대 4회전 × 10열 = 40개)를 가상 보드에 시뮬레이션하여 최고점 목표 `(targetX, targetRotation)`를 산출합니다.

$$
\text{Score} = w_1 \cdot \text{ClearedLines} + w_2 \cdot \text{Holes} + w_3 \cdot \text{AggregateHeight} + w_4 \cdot \text{Bumpiness}
$$

* **ClearedLines:** 1줄 $+0.5$, 2줄 $+2.0$, 3줄 $+4.5$, 4줄 $+10.0$
* **Holes:** 위에 블록이 막힌 빈칸 수 ($w_2 \approx -0.75$)
* **AggregateHeight:** 10개 열의 최고 높이 합 ($w_3 \approx -0.51$)
* **Bumpiness:** 인접 열 높이 차의 절댓값 합 $\sum_{i=0}^{8} |h_i - h_{i+1}|$ ($w_4 \approx -0.18$)
* **액션 큐:** 목표 좌표까지 명령 배열을 생성하고, 난이도별 인터벌로 1개씩 실행.

---

## 6. 반응형 UI/UX 및 입력 기술 스펙

* **공통 디자인 토큰:** 배경 `#0F172A`, 카드/보드 `#1E293B`, 기본 글자 `#F8FAFC`, 보조 글자 `#CBD5E1`, 강조 `#2563EB`, 승/패/무 `#4ADE80` / `#FB7185` / `#FBBF24`
* **사운드:** MVP 범위에서 제외 (추후 확장 시 외부 파일 없이 Web Audio API 비프음으로 구현).

### 6.1. PC 레이아웃 (`min-width: 768px`, Landscape)

```text
[header.top-bar] -> [홈] [VS TETRIS] | TIME | 난이도 | [일시정지]
[div.game-wrapper (flex-row, justify-center, gap: 32px)]
 ├── [section.board-container.player (flex-row)]
 │    ├── [aside.left-panel]  -> Hold Canvas + Garbage Gauge Bar
 │    ├── [canvas.main-board] -> 300px x 600px (1칸 = 30px)
 │    └── [aside.right-panel] -> Next 3 Canvas + Score/Combo HUD
 └── [section.board-container.ai (flex-row)]
      ├── [aside.left-panel]  -> Hold Canvas + Garbage Gauge Bar
      ├── [canvas.main-board] -> 300px x 600px (1칸 = 30px)
      └── [aside.right-panel] -> Next 3 Canvas + Score/Combo HUD
```

### 6.2. 모바일 레이아웃 (`max-width: 767px`, Portrait)

```text
[div.game-wrapper (flex-col, height: 100dvh, justify-between)]
 ├── [header.top-bar (height: 44px)] -> [홈], Pause, Timer, Difficulty
 ├── [main.play-area (flex-row, flex-1, items-center, justify-center)]
 │    ├── [aside.left-hud (width: 18%)]  -> Hold + Next 2
 │    ├── [canvas.player-board (width: 58%, aspect-ratio: 1/2)]
 │    └── [aside.right-hud (width: 24%)] -> AI Mini Canvas (1:2) + Garbage Bar
 └── [footer.touch-controls (height: 140px, touch-action: none)]
      ├── [div.d-pad]       -> Left, Down, Right (DAS 지원)
      ├── [div.center-btn]  -> Hard Drop
      └── [div.action-btns] -> Rotate CW, Hold
```

### 6.3. 입력 최적화

* **PC 키보드:** OS 기본 키 반복 딜레이를 무시하고 자체 **DAS(150ms)** / **ARR(40ms)** 구현.
* **모바일 터치:** 버튼 영역에 `touch-action: none; user-select: none;` 적용, `touchstart`/`touchend` 이벤트로 지연 제거.

---

## 7. 테스트 체크리스트 (QA Checklist)

* \[ \] 7-Bag 생성기가 7종 테트로미노를 중복/누락 없이 1세트씩 제공하는가?
* \[ \] Wall Kick 회전이 벽 및 기존 블록 근처에서 자연스럽게 동작하는가?
* \[ \] 2/3/4줄 삭제 및 Back-to-Back, 콤보 보너스가 정확한 방해 줄 수로 계산되는가?
* \[ \] 내 대기열에 방해 줄이 있을 때 줄 삭제 시 상쇄(Counter) 후 잔여분만 상대에게 전송되는가?
* \[ \] 스폰 영역 침범(Top Out) 시 즉시 `GAME_OVER`로 전이하고 승패가 정확히 판정되는가?
* \[ \] AI가 Easy/Normal/Hard 난이도별 속도와 실수율에 맞춰 정상 동작하는가?
* \[ \] `PAUSED` 상태에서 양쪽 보드 타이머와 AI 움직임이 모두 정지하는가?
* \[ \] `360px` 모바일과 `768px` 이상 PC 화면에서 가로 스크롤 및 겹침 없이 동작하고 `[홈]` 버튼이 작동하는가?