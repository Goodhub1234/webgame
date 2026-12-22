# 교육용 웹 블랙잭 기능 명세서 (b_spec.md)

## 1. 문서 개요

* **관련 문서**: `docs/b_plan.md` (기획서), `docs/b_progress.md` (진행 기록)
* **목적**: 순수 HTML5, CSS3, Vanilla JavaScript 기반 교육용 블랙잭 웹 게임의 상태 머신, 데이터 스키마, PC/모바일 UI 규격, 핵심 함수 인터페이스, 예외 처리 기준 및 검증 체크리스트를 정의한다.
* **파일 구조**: `web-arcade/games/blackjack/` (`index.html`, `style.css`, `script.js`)
* **저장소**: 서버 및 외부 유료 API 없이 브라우저 `localStorage`(`edu_blackjack_stats_v1`)만 사용한다.

---

## 2. 기능 요구사항 (Functional Requirements)

우선순위는 **P0(필수)**, **P1(권장)**, \*\*P2(확장)\*\*로 구분한다.

| ID | 분류 | 요구사항 설명 | 우선순위 |
| :--- | :--- | :--- | :---: |
| **FR-01** | 덱/카드 | 표준 52장 카드를 생성하고 Fisher-Yates 알고리즘으로 무작위 셔플한다. | P0 |
| **FR-02** | 덱/카드 | 남은 카드가 25% 미만(13장 미만)이면 다음 라운드 시작 전 자동으로 새 덱을 생성·셔플하고 사용자에게 안내한다. | P0 |
| **FR-03** | 점수 계산 | `A`를 `11`로 우선 계산하되 `21` 초과 시 `1`로 자동 전환하며, `Soft`/`Hard` 상태와 전환 알림을 표시한다. | P0 |
| **FR-04** | 진행/규칙 | 초기 분배 시 딜러의 두 번째 카드를 숨김(`isFaceUp: false`) 처리하고, 오픈된 카드 점수만 노출한다. | P0 |
| **FR-05** | 진행/규칙 | 플레이어 턴에 `Hit`, `Stand` 기능을 제공하고, `21` 초과 시 딜러 턴 없이 즉시 패배(Bust) 처리한다. | P0 |
| **FR-06** | 진행/규칙 | 딜러 턴에 홀 카드를 공개하고, `16 이하 Hit / 17 이상 Stand(S17)` 규칙으로 `500ms` 간격 자동 드로우를 수행한다. | P0 |
| **FR-07** | 진행/규칙 | 내추럴 블랙잭(3:2), 일반 승리(1:1), 동점 Push(원금 반환, 양측 블랙잭 포함) 배당을 정확히 정산한다. | P0 |
| **FR-08** | 베팅/자금 | 초기 잔고 `1,000`, 최소 베팅 `10`, 최대 베팅 `500` 한도 내에서 `10/50/100/500` 칩 베팅과 `Clear` 기능을 제공한다. | P0 |
| **FR-09** | 베팅/자금 | `Rebet`(직전 베팅 유지), `Half`(잔고 50%), `All-in`(한도 내 전액) 편의 베팅 버튼을 제공한다. | P1 |
| **FR-10** | 특수 베팅 | 초기 2장 & 잔고 충족 시 `Double Down`(베팅 2배, 카드 1장 후 자동 Stand)을 지원한다. | P1 |
| **FR-11** | 특수 베팅 | 딜러 오픈 카드가 `A`일 때 별도 `INSURANCE_OFFER` 단계에서 `Insurance`(원 베팅 50%, 딜러 블랙잭 시 2:1) 또는 `No Insurance`를 선택한다. | P2 |
| **FR-12** | 상태/예외 | `DEALING`, `DEALER_TURN` 중 모든 조작 버튼을 비활성화하여 중복 클릭을 방지한다. | P0 |
| **FR-13** | 저장/통계 | 잔고, 최고 잔고, 누적 손익, 승/패/무/블랙잭 횟수, 최근 10판 히스토리를 `localStorage`에 저장·복원한다. | P0 |
| **FR-14** | 파산/구제 | 잔고가 최소 베팅금(`10`) 미만이면 `GAME_OVER`로 전이하고 `Refill +1,000` 및 `Reset Game` 버튼을 제공한다. | P0 |
| **FR-15** | 모바일/PC UI | PC(`768px` 이상)와 모바일(`767px` 이하) 2종 레이아웃, 터치 친화적 버튼(최소 높이 `44px`), 상단 `[홈]` 버튼을 제공한다. | P0 |

---

## 3. 상태 머신 (Game State Machine)

게임은 항상 아래 7가지 상태 중 하나에 머무르며, 정의되지 않은 상태 전이는 허용하지 않는다.

| 상태 코드 | 설명 | 활성화된 조작 |
| :--- | :--- | :--- |
| `BETTING` | 라운드 시작 전 칩을 베팅하는 단계 | 칩(`10/50/100/500`), `Clear`, `Rebet`, `Half`, `All-in`, `Deal`(최소 베팅 이상일 때) |
| `DEALING` | 초기 카드 2장씩 분배 및 딜러 1장 숨김 처리 중 | 모든 게임 버튼 잠금 (애니메이션 보호) |
| `INSURANCE_OFFER` | 딜러 오픈 카드가 `A`일 때 인슈어런스 선택 및 딜러 블랙잭 확인(Peek) 대기 단계 | `Insurance`(잔고 충족 시), `No Insurance` |
| `PLAYER_TURN` | 플레이어 의사결정 단계 | `Hit`, `Stand`, 조건 충족 시 `Double Down` |
| `DEALER_TURN` | 딜러 홀 카드 공개 및 S17 규칙 자동 드로우 | 모든 게임 버튼 잠금 |
| `SETTLEMENT` | 승패 판정, 배당 정산, 통계/히스토리 저장 | `New Round` (또는 잔고 부족 시 `GAME_OVER`로 자동 전이) |
| `GAME_OVER` | 보유 잔고 < 최소 베팅금(`10`) 상태 | `Reset Game` (초기화), `Refill +1,000` (학습용 리필) |

### 상태 전이 흐름

1. `BETTING` → (`Deal` 클릭) → `DEALING`
2. `DEALING` → 초기 분배 완료 후:
   * 딜러 오픈 카드가 `A`이면 → `INSURANCE_OFFER`
   * 딜러 오픈 카드가 `A`가 아니고, 양측 중 내추럴 블랙잭 존재 시 → `SETTLEMENT`
   * 그 외 → `PLAYER_TURN`
3. `INSURANCE_OFFER` → (`Insurance` 또는 `No Insurance` 클릭) → 딜러 홀 카드 확인(Peek):
   * 딜러가 내추럴 블랙잭이면 → 홀 카드 공개 후 즉시 `SETTLEMENT` (인슈어런스 적중 시 2:1 정산 포함)
   * 플레이어만 내추럴 블랙잭이면 → `SETTLEMENT`
   * 양측 모두 블랙잭이 아니면 → `PLAYER_TURN`
4. `PLAYER_TURN`:
   * `Hit` 후 버스트(`score > 21`) → `SETTLEMENT`
   * `Stand` → `DEALER_TURN`
   * `Double Down` 후 카드 1장 수령 → 버스트면 `SETTLEMENT`, 아니면 `DEALER_TURN`
5. `DEALER_TURN` → (`score >= 17` 또는 버스트 도달) → `SETTLEMENT`
6. `SETTLEMENT` → 잔고 >= `10`이면 `New Round` 클릭 시 `BETTING`, 잔고 < `10`이면 `GAME_OVER`
7. `GAME_OVER` → `Reset Game` 또는 `Refill` → `BETTING`

---

## 4. 데이터 스키마 및 저장 구조

### 4.1 런타임 상태 객체 (`gameState`)

```javascript
const gameState = {
  phase: 'BETTING',        // 'BETTING' | 'DEALING' | 'INSURANCE_OFFER' | 'PLAYER_TURN' | 'DEALER_TURN' | 'SETTLEMENT' | 'GAME_OVER'
  deck: [],
  playerHand: [],
  dealerHand: [],
  bankroll: 1000,
  currentBet: 0,
  lastBet: 0,
  insuranceBet: 0,
  isDoubledDown: false,
  config: {
    minBet: 10,
    maxBet: 500,
    initialBankroll: 1000,
    reshuffleRatio: 0.25,
    dealerStandOnSoft17: true
  }
};
```

### 4.2 `localStorage` 영속 데이터 (`edu_blackjack_stats_v1`)

```javascript
{
  bankroll: 1000,
  peakBankroll: 1000,
  totalProfit: 0,
  roundsPlayed: 0,
  wins: 0,
  losses: 0,
  pushes: 0,
  blackjacks: 0,
  history: [               // 최근 최대 10판 기록 (FIFO)
    {
      round: 1,
      bet: 50,
      playerScore: 20,
      dealerScore: 18,
      outcome: 'WIN',      // 'BLACKJACK' | 'WIN' | 'LOSE' | 'BUST' | 'PUSH'
      delta: 50,
      reason: '점수 우세'
    }
  ]
}
```

---

## 5. PC / 모바일 UI 레이아웃 및 디자인 시스템

### 5.1 PC 와이어프레임 (`768px` 이상, 가로형)

```text
+-------------------------------------------------------------------+
| [홈]  교육용 웹 블랙잭           잔고: 1,000 | 베팅: 50 | 덱: 48/52 |
+-------------------------------------------------------------------+
|  [통계 패널 (좌)]    |       [게임 테이블 (중앙)]      | [히스토리 (우)] |
|  최고 잔고: 1,200    |  딜러 [??]  [A♠] [??]          |  R1: WIN +50  |
|  누적 손익: +200     |                                |  R2: LOSE -20 |
|  승/패/무: 4/2/1     |  "인슈어런스 하시겠습니까?"      |  ...          |
|  블랙잭: 1           |                                |               |
|                      |  플레이어 [Hard 17] [10♥][7♣]  |               |
+-------------------------------------------------------------------+
|   [10] [50] [100] [500] [Clear] [Rebet] [Deal] / [Hit] [Stand]    |
+-------------------------------------------------------------------+
```

### 5.2 모바일 와이어프레임 (`767px` 이하, 세로형)

```text
+----------------------------------+
| [홈] 교육용 블랙잭     덱: 48/52 |
| 잔고: 1,000   베팅: 50  (+200)   |
+----------------------------------+
| 딜러 [??]                        |
|   [A♠]  [뒷면]                   |
|                                  |
|  "카드를 선택하거나 Stand 하세요" |
|                                  |
| 플레이어 [Hard 17]               |
|   [10♥] [7♣]                     |
+----------------------------------+
| [Hit]  [Stand]  [Double Down]    |
| [10][50][100][500] [Clear][Deal] |
+----------------------------------+
| 최근 기록 (아코디언/스크롤 테이블) |
+----------------------------------+
```

### 5.3 공통 디자인 토큰

* **배경 / 카드**: `#0F172A` / `#1E293B`
* **기본 / 보조 글자**: `#F8FAFC` / `#CBD5E1`
* **주요 버튼**: `#2563EB` 배경 / `#FFFFFF` 글자 (최소 높이 `44px`)
* **승리 / 패배 / 무승부**: `#4ADE80` / `#FB7185` / `#FBBF24`

---

## 6. 핵심 함수 명세 및 배당 공식

### 6.1 주요 함수

| 함수명 | 동작 명세 |
| :--- | :--- |
| `createDeck()` / `shuffleDeck(deck)` | 52장 생성 및 Fisher-Yates 셔플 |
| `ensureDeckAvailable()` | 잔여 25% 미만(13장 미만) 시 자동 리셔플 및 안내 |
| `calculateScore(hand)` | `{ score, isSoft, aceAdjusted }` 반환 (`isFaceUp: true`만 합산) |
| `canInsure()` | `phase === 'INSURANCE_OFFER' && insuranceBet === 0 && bankroll >= Math.floor(currentBet * 0.5)` |
| `handleInsuranceChoice(accept)` | 수락 시 인슈어런스 차감 후 딜러 홀 카드 Peek → 결과에 따라 `SETTLEMENT` 또는 `PLAYER_TURN` 전이 |
| `canDoubleDown()` | `phase === 'PLAYER_TURN' && playerHand.length === 2 && bankroll >= currentBet` |
| `playDealerTurn()` | 홀 카드 공개 → `500ms` 간격으로 `score < 17`이면 Hit → `settleRound()` |

### 6.2 배당 및 정산 공식

* **블랙잭(내추럴 21) 승리**: `bankroll += currentBet + Math.floor(currentBet * 1.5)`
* **일반 승리 / 딜러 버스트**: `bankroll += currentBet * 2`
* **동점 (Push)**: `bankroll += currentBet`
* **인슈어런스 적중 (딜러 블랙잭)**: `bankroll += insuranceBet * 3`
* **패배 / 플레이어 버스트**: 추가 지급 없음

---

## 7. 구현 및 검증 체크리스트 (QA Checklist)

* \[ \] 새 덱 생성 시 정확히 52장이며 중복 카드가 없는가?
* \[ \] 덱 잔여량이 13장(25%) 미만일 때 자동 리셔플과 안내 메시지가 동작하는가?
* \[ \] `A + A + 9 = 21 (Soft)` 등 다중 `A`가 포함된 경우에도 정확히 `11 → 1` 전환되는가?
* \[ \] 딜러 오픈 카드가 `A`일 때 `INSURANCE_OFFER` 단계로 진입하고, 수락/거절 후 딜러 블랙잭 Peek이 정확히 동작하는가?
* \[ \] 플레이어 버스트(`> 21`) 시 딜러 턴 없이 즉시 패배 처리되는가?
* \[ \] 양측 모두 내추럴 블랙잭일 때 `Push`로 처리되는가?
* \[ \] `DEALING`, `DEALER_TURN` 중 모든 버튼이 잠겨 중복 클릭이 방지되는가?
* \[ \] 새로고침 후에도 `localStorage`에서 잔고·통계·최근 10판 기록이 복원되는가?
* \[ \] `360px` 모바일과 `768px` 이상 PC 화면에서 가로 스크롤 및 겹침 없이 동작하고 `[홈]` 버튼이 작동하는가?