(() => {
  "use strict";

  const STORAGE_KEY = "edu_blackjack_stats_v1";
  const SUITS = ["spades", "hearts", "diamonds", "clubs"];
  const SUIT_SYMBOLS = {
    spades: "♠",
    hearts: "♥",
    diamonds: "♦",
    clubs: "♣",
  };
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const FULL_DECK_SIZE = 52;

  const gameState = {
    phase: "BETTING", // BETTING | DEALING | INSURANCE_OFFER | PLAYER_TURN | DEALER_TURN | SETTLEMENT | GAME_OVER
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
      maxBet: Infinity,
      initialBankroll: 1000,
      reshuffleRatio: 0.25,
      dealerStandOnSoft17: true,
    },
  };

  const stats = {
    bankroll: 1000,
    peakBankroll: 1000,
    totalProfit: 0,
    roundsPlayed: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    blackjacks: 0,
    history: [],
  };

  let statusText = "칩을 선택해 베팅한 뒤 Deal을 눌러 시작하세요.";
  let statusTone = ""; // '' | 'is-win' | 'is-loss' | 'is-draw'
  let noticeText = "";
  let dealerTimerId = null;

  // DOM 요소
  const bankrollDisplay = document.getElementById("bankroll-display");
  const betDisplay = document.getElementById("bet-display");
  const deckDisplay = document.getElementById("deck-display");
  const statPeak = document.getElementById("stat-peak");
  const statProfit = document.getElementById("stat-profit");
  const statRounds = document.getElementById("stat-rounds");
  const statWld = document.getElementById("stat-wld");
  const statBlackjacks = document.getElementById("stat-blackjacks");
  const dealerScoreBadge = document.getElementById("dealer-score-badge");
  const playerScoreBadge = document.getElementById("player-score-badge");
  const dealerCardsEl = document.getElementById("dealer-cards");
  const playerCardsEl = document.getElementById("player-cards");
  const statusMessageEl = document.getElementById("status-message");
  const noticeMessageEl = document.getElementById("notice-message");
  const historyListEl = document.getElementById("history-list");

  const bettingControls = document.getElementById("betting-controls");
  const insuranceControls = document.getElementById("insurance-controls");
  const playerControls = document.getElementById("player-controls");
  const settlementControls = document.getElementById("settlement-controls");
  const gameoverControls = document.getElementById("gameover-controls");

  const chipButtons = Array.from(document.querySelectorAll(".btn-chip"));
  const clearBetBtn = document.getElementById("clear-bet-btn");
  const rebetBtn = document.getElementById("rebet-btn");
  const halfBetBtn = document.getElementById("half-bet-btn");
  const allinBetBtn = document.getElementById("allin-bet-btn");
  const dealBtn = document.getElementById("deal-btn");
  const insuranceYesBtn = document.getElementById("insurance-yes-btn");
  const insuranceNoBtn = document.getElementById("insurance-no-btn");
  const hitBtn = document.getElementById("hit-btn");
  const standBtn = document.getElementById("stand-btn");
  const doubleBtn = document.getElementById("double-btn");
  const newRoundBtn = document.getElementById("new-round-btn");
  const refillBtn = document.getElementById("refill-btn");
  const resetGameBtn = document.getElementById("reset-game-btn");

  function getCardBaseValue(rank) {
    if (rank === "A") return 11;
    if (["K", "Q", "J"].includes(rank)) return 10;
    return Number(rank);
  }

  function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({
          suit,
          rank,
          value: getCardBaseValue(rank),
          isFaceUp: true,
        });
      }
    }
    return deck;
  }

  function shuffleDeck(deck) {
    const arr = [...deck];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function ensureDeckAvailable() {
    const threshold = Math.ceil(FULL_DECK_SIZE * gameState.config.reshuffleRatio); // 13장 미만
    if (gameState.deck.length < threshold) {
      gameState.deck = shuffleDeck(createDeck());
      noticeText = "남은 카드가 13장(25%) 미만이어서 새 52장 덱을 셔플했습니다.";
    }
  }

  function drawCard(isFaceUp = true) {
    if (gameState.deck.length === 0) {
      gameState.deck = shuffleDeck(createDeck());
    }
    const card = gameState.deck.pop();
    card.isFaceUp = isFaceUp;
    return card;
  }

  function calculateScore(hand, includeHidden = false) {
    let score = 0;
    let acesAsEleven = 0;
    let aceAdjusted = false;

    for (const card of hand) {
      if (!includeHidden && !card.isFaceUp) continue;
      score += card.value;
      if (card.rank === "A") {
        acesAsEleven += 1;
      }
    }

    while (score > 21 && acesAsEleven > 0) {
      score -= 10;
      acesAsEleven -= 1;
      aceAdjusted = true;
    }

    return {
      score,
      isSoft: acesAsEleven > 0,
      aceAdjusted,
    };
  }

  function isNaturalBlackjack(hand) {
    if (hand.length !== 2) return false;
    return calculateScore(hand, true).score === 21;
  }

  function canInsure() {
    const insCost = Math.floor(gameState.currentBet * 0.5);
    return (
      gameState.phase === "INSURANCE_OFFER" &&
      gameState.insuranceBet === 0 &&
      insCost > 0 &&
      gameState.bankroll >= insCost
    );
  }

  function canDoubleDown() {
    return (
      gameState.phase === "PLAYER_TURN" &&
      gameState.playerHand.length === 2 &&
      gameState.bankroll >= gameState.currentBet
    );
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.bankroll === "number") {
        stats.bankroll = parsed.bankroll;
        gameState.bankroll = parsed.bankroll;
      }
      if (typeof parsed.peakBankroll === "number") stats.peakBankroll = parsed.peakBankroll;
      if (typeof parsed.totalProfit === "number") stats.totalProfit = parsed.totalProfit;
      if (typeof parsed.roundsPlayed === "number") stats.roundsPlayed = parsed.roundsPlayed;
      if (typeof parsed.wins === "number") stats.wins = parsed.wins;
      if (typeof parsed.losses === "number") stats.losses = parsed.losses;
      if (typeof parsed.pushes === "number") stats.pushes = parsed.pushes;
      if (typeof parsed.blackjacks === "number") stats.blackjacks = parsed.blackjacks;
      if (Array.isArray(parsed.history)) stats.history = parsed.history.slice(0, 10);
    } catch {
      // localStorage 손상 시 기본값 유지
    }
  }

  function saveStats() {
    stats.bankroll = gameState.bankroll;
    if (gameState.bankroll > stats.peakBankroll) {
      stats.peakBankroll = gameState.bankroll;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // 저장 공간 오류 무시
    }
  }

  function renderCards(container, hand) {
    container.innerHTML = "";
    for (const card of hand) {
      const cardEl = document.createElement("div");
      cardEl.className = "playing-card";
      if (!card.isFaceUp) {
        cardEl.classList.add("is-back");
        cardEl.textContent = "?";
        cardEl.setAttribute("aria-label", "뒷면 카드");
      } else {
        if (card.suit === "hearts" || card.suit === "diamonds") {
          cardEl.classList.add("is-red");
        }
        const rankEl = document.createElement("span");
        rankEl.className = "card-rank";
        rankEl.textContent = card.rank;

        const suitEl = document.createElement("span");
        suitEl.className = "card-suit";
        suitEl.textContent = SUIT_SYMBOLS[card.suit];

        cardEl.append(rankEl, suitEl);
        cardEl.setAttribute("aria-label", `${SUIT_SYMBOLS[card.suit]} ${card.rank}`);
      }
      container.appendChild(cardEl);
    }
  }

  function formatScoreLabel(hand) {
    if (hand.length === 0) return "0";
    const info = calculateScore(hand, false);
    const hasHidden = hand.some((c) => !c.isFaceUp);
    const typeLabel = info.isSoft ? "Soft" : "Hard";
    const adjustLabel = info.aceAdjusted ? " (A:11→1)" : "";
    return `${typeLabel} ${info.score}${hasHidden ? "+?" : ""}${adjustLabel}`;
  }

  function renderHistory() {
    historyListEl.innerHTML = "";
    if (stats.history.length === 0) {
      const emptyEl = document.createElement("li");
      emptyEl.className = "history-empty";
      emptyEl.textContent = "아직 완료된 라운드가 없습니다.";
      historyListEl.appendChild(emptyEl);
      return;
    }

    for (const item of stats.history) {
      const li = document.createElement("li");
      li.className = "history-item";

      const left = document.createElement("span");
      left.textContent = `R${item.round}: ${item.outcome} (${item.playerScore} vs ${item.dealerScore})`;

      const right = document.createElement("span");
      const sign = item.delta > 0 ? "+" : "";
      right.textContent = `${sign}${item.delta.toLocaleString()}`;
      if (item.delta > 0) right.className = "outcome-win";
      else if (item.delta < 0) right.className = "outcome-loss";
      else right.className = "outcome-draw";

      li.append(left, right);
      historyListEl.appendChild(li);
    }
  }

  function render() {
    bankrollDisplay.textContent = gameState.bankroll.toLocaleString();
    betDisplay.textContent = gameState.currentBet.toLocaleString();
    deckDisplay.textContent = `${gameState.deck.length}/${FULL_DECK_SIZE}`;

    statPeak.textContent = stats.peakBankroll.toLocaleString();
    const profitSign = stats.totalProfit > 0 ? "+" : "";
    statProfit.textContent = `${profitSign}${stats.totalProfit.toLocaleString()}`;
    statRounds.textContent = String(stats.roundsPlayed);
    statWld.textContent = `${stats.wins} / ${stats.losses} / ${stats.pushes}`;
    statBlackjacks.textContent = String(stats.blackjacks);

    renderCards(dealerCardsEl, gameState.dealerHand);
    renderCards(playerCardsEl, gameState.playerHand);
    dealerScoreBadge.textContent = formatScoreLabel(gameState.dealerHand);
    playerScoreBadge.textContent = formatScoreLabel(gameState.playerHand);

    statusMessageEl.textContent = statusText;
    statusMessageEl.className = `status-banner ${statusTone}`.trim();

    if (noticeText) {
      noticeMessageEl.textContent = noticeText;
      noticeMessageEl.hidden = false;
    } else {
      noticeMessageEl.hidden = true;
    }

    const phase = gameState.phase;
    const isLocked = phase === "DEALING" || phase === "DEALER_TURN";

    bettingControls.hidden = phase !== "BETTING" && !isLocked;
    insuranceControls.hidden = phase !== "INSURANCE_OFFER";
    playerControls.hidden = phase !== "PLAYER_TURN";
    settlementControls.hidden = phase !== "SETTLEMENT";
    gameoverControls.hidden = phase !== "GAME_OVER";

    if (phase === "BETTING") {
      chipButtons.forEach((btn) => {
        const val = Number(btn.dataset.chip);
        btn.disabled = gameState.bankroll < val;
      });
      clearBetBtn.disabled = gameState.currentBet === 0;
      rebetBtn.disabled =
        gameState.lastBet < gameState.config.minBet ||
        gameState.bankroll + gameState.currentBet < gameState.config.minBet;
      halfBetBtn.disabled = gameState.bankroll + gameState.currentBet < gameState.config.minBet * 2;
      allinBetBtn.disabled = gameState.bankroll + gameState.currentBet < gameState.config.minBet;
      dealBtn.disabled = gameState.currentBet < gameState.config.minBet;
    } else if (isLocked) {
      bettingControls.hidden = true;
    }

    insuranceYesBtn.disabled = !canInsure();
    insuranceNoBtn.disabled = phase !== "INSURANCE_OFFER";

    hitBtn.disabled = phase !== "PLAYER_TURN";
    standBtn.disabled = phase !== "PLAYER_TURN";
    doubleBtn.disabled = !canDoubleDown();

    newRoundBtn.disabled = phase !== "SETTLEMENT";
    refillBtn.disabled = phase !== "GAME_OVER";
    resetGameBtn.disabled = phase !== "GAME_OVER";

    renderHistory();
  }

  function addBet(amount) {
    if (gameState.phase !== "BETTING") return;
    if (gameState.bankroll < amount) return;
    gameState.bankroll -= amount;
    gameState.currentBet += amount;
    noticeText = "";
    render();
  }

  function clearBet() {
    if (gameState.phase !== "BETTING") return;
    gameState.bankroll += gameState.currentBet;
    gameState.currentBet = 0;
    render();
  }

  function setExactBet(targetAmount) {
    if (gameState.phase !== "BETTING") return;
    gameState.bankroll += gameState.currentBet;
    gameState.currentBet = 0;
    const clamped = Math.min(targetAmount, gameState.bankroll);
    if (clamped >= gameState.config.minBet) {
      gameState.bankroll -= clamped;
      gameState.currentBet = clamped;
    }
    render();
  }

  function revealDealerHoleCard() {
    for (const card of gameState.dealerHand) {
      card.isFaceUp = true;
    }
  }

  function settleRound() {
    revealDealerHoleCard();
    const playerInfo = calculateScore(gameState.playerHand, true);
    const dealerInfo = calculateScore(gameState.dealerHand, true);
    const playerBJ = isNaturalBlackjack(gameState.playerHand);
    const dealerBJ = isNaturalBlackjack(gameState.dealerHand);

    let outcome = "LOSE";
    let payout = 0;
    let reason = "";

    if (playerInfo.score > 21) {
      outcome = "BUST";
      payout = 0;
      reason = "플레이어 버스트 (21 초과)";
      statusTone = "is-loss";
      stats.losses += 1;
    } else if (playerBJ && dealerBJ) {
      outcome = "PUSH";
      payout = gameState.currentBet;
      reason = "양측 내추럴 블랙잭 동점";
      statusTone = "is-draw";
      stats.pushes += 1;
    } else if (playerBJ) {
      outcome = "BLACKJACK";
      payout = gameState.currentBet + Math.floor(gameState.currentBet * 1.5);
      reason = "내추럴 블랙잭 3:2 배당";
      statusTone = "is-win";
      stats.wins += 1;
      stats.blackjacks += 1;
    } else if (dealerBJ) {
      outcome = "LOSE";
      payout = 0;
      reason = "딜러 내추럴 블랙잭";
      statusTone = "is-loss";
      stats.losses += 1;
    } else if (dealerInfo.score > 21) {
      outcome = "WIN";
      payout = gameState.currentBet * 2;
      reason = "딜러 버스트";
      statusTone = "is-win";
      stats.wins += 1;
    } else if (playerInfo.score > dealerInfo.score) {
      outcome = "WIN";
      payout = gameState.currentBet * 2;
      reason = "점수 우세";
      statusTone = "is-win";
      stats.wins += 1;
    } else if (playerInfo.score < dealerInfo.score) {
      outcome = "LOSE";
      payout = 0;
      reason = "딜러 점수 우세";
      statusTone = "is-loss";
      stats.losses += 1;
    } else {
      outcome = "PUSH";
      payout = gameState.currentBet;
      reason = "동점 (원금 반환)";
      statusTone = "is-draw";
      stats.pushes += 1;
    }

    let insurancePayout = 0;
    if (gameState.insuranceBet > 0 && dealerBJ) {
      insurancePayout = gameState.insuranceBet * 3;
      reason += " · 인슈어런스 적중(2:1)";
    }

    gameState.bankroll += payout + insurancePayout;
    const totalWagered = gameState.currentBet + gameState.insuranceBet;
    const delta = payout + insurancePayout - totalWagered;

    stats.roundsPlayed += 1;
    stats.totalProfit += delta;
    stats.history.unshift({
      round: stats.roundsPlayed,
      bet: gameState.currentBet,
      playerScore: playerInfo.score,
      dealerScore: dealerInfo.score,
      outcome,
      delta,
      reason,
    });
    if (stats.history.length > 10) {
      stats.history.length = 10;
    }

    const deltaText = delta > 0 ? `+${delta.toLocaleString()}` : delta.toLocaleString();
    statusText = `${outcome}! ${reason} (${deltaText})`;

    if (gameState.bankroll < gameState.config.minBet) {
      gameState.phase = "GAME_OVER";
      noticeText = "잔고가 최소 베팅금(10) 미만입니다. Refill 또는 Reset Game을 선택하세요.";
    } else {
      gameState.phase = "SETTLEMENT";
    }

    saveStats();
    render();
  }

  function playDealerTurn() {
    gameState.phase = "DEALER_TURN";
    revealDealerHoleCard();
    statusText = "딜러 턴 진행 중... (16 이하 Hit / 17 이상 Stand)";
    statusTone = "";
    render();

    const step = () => {
      const dealerInfo = calculateScore(gameState.dealerHand, true);
      if (dealerInfo.score < 17) {
        gameState.dealerHand.push(drawCard(true));
        render();
        dealerTimerId = window.setTimeout(step, 500);
      } else {
        dealerTimerId = null;
        settleRound();
      }
    };

    dealerTimerId = window.setTimeout(step, 500);
  }

  function startDeal() {
    if (gameState.phase !== "BETTING") return;
    if (gameState.currentBet < gameState.config.minBet) {
      return;
    }

    gameState.lastBet = gameState.currentBet;
    gameState.phase = "DEALING";
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.insuranceBet = 0;
    gameState.isDoubledDown = false;
    noticeText = "";
    statusText = "카드를 분배하고 있습니다...";
    statusTone = "";

    ensureDeckAvailable();
    render();

    gameState.playerHand.push(drawCard(true));
    gameState.dealerHand.push(drawCard(true));
    gameState.playerHand.push(drawCard(true));
    gameState.dealerHand.push(drawCard(false));

    window.setTimeout(() => {
      const dealerUpCard = gameState.dealerHand[0];
      if (dealerUpCard.rank === "A") {
        gameState.phase = "INSURANCE_OFFER";
        statusText = "딜러 오픈 카드가 A입니다. 인슈어런스(베팅 50%)를 하시겠습니까?";
        render();
        return;
      }

      if (isNaturalBlackjack(gameState.playerHand) || isNaturalBlackjack(gameState.dealerHand)) {
        settleRound();
        return;
      }

      gameState.phase = "PLAYER_TURN";
      statusText = "Hit, Stand 또는 Double Down을 선택하세요.";
      render();
    }, 350);
  }

  function handleInsuranceChoice(accept) {
    if (gameState.phase !== "INSURANCE_OFFER") return;
    if (accept && canInsure()) {
      const insCost = Math.floor(gameState.currentBet * 0.5);
      gameState.bankroll -= insCost;
      gameState.insuranceBet = insCost;
    }

    if (isNaturalBlackjack(gameState.dealerHand) || isNaturalBlackjack(gameState.playerHand)) {
      settleRound();
      return;
    }

    gameState.phase = "PLAYER_TURN";
    statusText = "딜러 블랙잭이 아닙니다. Hit, Stand 또는 Double Down을 선택하세요.";
    render();
  }

  function handleHit() {
    if (gameState.phase !== "PLAYER_TURN") return;
    gameState.playerHand.push(drawCard(true));
    const playerInfo = calculateScore(gameState.playerHand, true);
    if (playerInfo.score > 21) {
      settleRound();
      return;
    }
    if (playerInfo.aceAdjusted) {
      noticeText = "에이스(A)가 11에서 1로 자동 전환되었습니다.";
    }
    render();
  }

  function handleStand() {
    if (gameState.phase !== "PLAYER_TURN") return;
    playDealerTurn();
  }

  function handleDoubleDown() {
    if (!canDoubleDown()) return;
    gameState.bankroll -= gameState.currentBet;
    gameState.currentBet *= 2;
    gameState.isDoubledDown = true;
    gameState.playerHand.push(drawCard(true));

    const playerInfo = calculateScore(gameState.playerHand, true);
    if (playerInfo.score > 21) {
      settleRound();
      return;
    }
    playDealerTurn();
  }

  function startNewRound() {
    if (gameState.phase !== "SETTLEMENT") return;
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.currentBet = 0;
    gameState.insuranceBet = 0;
    gameState.isDoubledDown = false;
    gameState.phase = "BETTING";
    statusTone = "";
    noticeText = "";
    statusText = "칩을 선택해 베팅한 뒤 Deal을 눌러 시작하세요.";
    ensureDeckAvailable();
    render();
  }

  function handleRefill() {
    if (gameState.phase !== "GAME_OVER") return;
    gameState.bankroll += gameState.config.initialBankroll;
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.currentBet = 0;
    gameState.insuranceBet = 0;
    gameState.phase = "BETTING";
    statusTone = "";
    noticeText = "학습용 자금 1,000이 리필되었습니다.";
    statusText = "칩을 선택해 베팅한 뒤 Deal을 눌러 시작하세요.";
    saveStats();
    render();
  }

  function handleResetGame() {
    if (dealerTimerId !== null) {
      clearTimeout(dealerTimerId);
      dealerTimerId = null;
    }
    gameState.phase = "BETTING";
    gameState.deck = shuffleDeck(createDeck());
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.bankroll = gameState.config.initialBankroll;
    gameState.currentBet = 0;
    gameState.lastBet = 0;
    gameState.insuranceBet = 0;
    gameState.isDoubledDown = false;

    stats.bankroll = gameState.config.initialBankroll;
    stats.peakBankroll = gameState.config.initialBankroll;
    stats.totalProfit = 0;
    stats.roundsPlayed = 0;
    stats.wins = 0;
    stats.losses = 0;
    stats.pushes = 0;
    stats.blackjacks = 0;
    stats.history = [];

    statusTone = "";
    noticeText = "게임과 통계가 초기화되었습니다.";
    statusText = "칩을 선택해 베팅한 뒤 Deal을 눌러 시작하세요.";
    saveStats();
    render();
  }

  // 이벤트 바인딩
  chipButtons.forEach((btn) => {
    btn.addEventListener("click", () => addBet(Number(btn.dataset.chip)));
  });
  clearBetBtn.addEventListener("click", clearBet);
  rebetBtn.addEventListener("click", () => setExactBet(gameState.lastBet));
  halfBetBtn.addEventListener("click", () => {
    const total = gameState.bankroll + gameState.currentBet;
    const half = Math.floor(total / 2 / 10) * 10;
    setExactBet(half);
  });
  allinBetBtn.addEventListener("click", () => {
    const total = gameState.bankroll + gameState.currentBet;
    setExactBet(total);
  });
  dealBtn.addEventListener("click", startDeal);
  insuranceYesBtn.addEventListener("click", () => handleInsuranceChoice(true));
  insuranceNoBtn.addEventListener("click", () => handleInsuranceChoice(false));
  hitBtn.addEventListener("click", handleHit);
  standBtn.addEventListener("click", handleStand);
  doubleBtn.addEventListener("click", handleDoubleDown);
  newRoundBtn.addEventListener("click", startNewRound);
  refillBtn.addEventListener("click", handleRefill);
  resetGameBtn.addEventListener("click", handleResetGame);

  // 초기화
  loadStats();
  gameState.deck = shuffleDeck(createDeck());
  if (gameState.bankroll < gameState.config.minBet) {
    gameState.phase = "GAME_OVER";
    statusText = "보유 잔고가 최소 베팅금(10) 미만입니다.";
  }
  render();
})();
