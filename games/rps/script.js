(() => {
  "use strict";

  const TOTAL_ROUNDS = 5;
  const CHOICES = ["가위", "바위", "보"];
  const WIN_MAP = {
    가위: "보",
    바위: "가위",
    보: "바위",
  };
  const CHOICE_SVGS = {
    가위: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="17" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="17" cy="18" r="4" fill="#FDA4AF"/>
      <circle cx="47" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="47" cy="18" r="4" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="21" ry="18" fill="#FDE68A" stroke="#78350F" stroke-width="2.5"/>
      <ellipse cx="32" cy="40" rx="14" ry="10" fill="#FFFBEB"/>
      <circle cx="23" cy="30" r="3" fill="#1E293B"/>
      <circle cx="22" cy="29" r="1" fill="#FFFFFF"/>
      <circle cx="41" cy="30" r="3" fill="#1E293B"/>
      <circle cx="40" cy="29" r="1" fill="#FFFFFF"/>
      <ellipse cx="18" cy="36" rx="3.8" ry="2.2" fill="#FDA4AF"/>
      <ellipse cx="46" cy="36" rx="3.8" ry="2.2" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="2.2" ry="1.6" fill="#FB7185"/>
      <path d="M28 38c1.5 2 3.5 2 4 0 .5 2 2.5 2 4 0" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
      <path d="M44 46V33a2.5 2.5 0 0 1 5 0v10m0-11a2.5 2.5 0 0 1 5 0v13c0 5-3.5 9-8 9h-2c-4 0-7-3-7-7v-3a2.5 2.5 0 0 1 5 0v2" fill="#FFFBEB" stroke="#78350F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
    바위: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="17" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="17" cy="18" r="4" fill="#FDA4AF"/>
      <circle cx="47" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="47" cy="18" r="4" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="21" ry="18" fill="#FDE68A" stroke="#78350F" stroke-width="2.5"/>
      <ellipse cx="32" cy="40" rx="14" ry="10" fill="#FFFBEB"/>
      <circle cx="23" cy="30" r="3" fill="#1E293B"/>
      <circle cx="22" cy="29" r="1" fill="#FFFFFF"/>
      <circle cx="41" cy="30" r="3" fill="#1E293B"/>
      <circle cx="40" cy="29" r="1" fill="#FFFFFF"/>
      <ellipse cx="18" cy="36" rx="4.2" ry="2.5" fill="#FDA4AF"/>
      <ellipse cx="46" cy="36" rx="4.2" ry="2.5" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="2.2" ry="1.6" fill="#FB7185"/>
      <path d="M28 38c1.5 2 3.5 2 4 0 .5 2 2.5 2 4 0" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
      <rect x="38" y="40" width="17" height="14" rx="7" fill="#FFFBEB" stroke="#78350F" stroke-width="2.2"/>
      <path d="M42 40v4m4-4v4m4-4v4" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    보: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="17" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="17" cy="18" r="4" fill="#FDA4AF"/>
      <circle cx="47" cy="18" r="8" fill="#FBBF24" stroke="#78350F" stroke-width="2.5"/>
      <circle cx="47" cy="18" r="4" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="21" ry="18" fill="#FDE68A" stroke="#78350F" stroke-width="2.5"/>
      <ellipse cx="32" cy="40" rx="14" ry="10" fill="#FFFBEB"/>
      <circle cx="23" cy="30" r="3" fill="#1E293B"/>
      <circle cx="22" cy="29" r="1" fill="#FFFFFF"/>
      <circle cx="41" cy="30" r="3" fill="#1E293B"/>
      <circle cx="40" cy="29" r="1" fill="#FFFFFF"/>
      <ellipse cx="18" cy="36" rx="3.8" ry="2.2" fill="#FDA4AF"/>
      <ellipse cx="46" cy="36" rx="3.8" ry="2.2" fill="#FDA4AF"/>
      <ellipse cx="32" cy="34" rx="2.2" ry="1.6" fill="#FB7185"/>
      <path d="M28 38c1.5 2 3.5 2 4 0 .5 2 2.5 2 4 0" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
      <path d="M40 44V34a2 2 0 0 1 4 0v7m0-9a2 2 0 0 1 4 0v9m0-8a2 2 0 0 1 4 0v8m0-5a2 2 0 0 1 4 0v11c0 5-3.5 8-8 8h-3c-4 0-7-3-7-7v-5a2 2 0 0 1 2 1Z" fill="#FFFBEB" stroke="#78350F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  };

  const game = {
    state: "ready", // ready | choosing | judging | review | finished
    round: 1,
    wins: 0,
    losses: 0,
    draws: 0,
    playerChoice: null,
    computerChoice: null,
    result: "",
  };

  const startScreen = document.getElementById("start-screen");
  const gameScreen = document.getElementById("game-screen");
  const roundDisplay = document.getElementById("round-display");
  const winsCount = document.getElementById("wins-count");
  const lossesCount = document.getElementById("losses-count");
  const drawsCount = document.getElementById("draws-count");
  const playerChoiceDisplay = document.getElementById("player-choice-display");
  const computerChoiceDisplay = document.getElementById("computer-choice-display");
  const resultDisplay = document.getElementById("result-display");
  const startBtn = document.getElementById("start-btn");
  const nextBtn = document.getElementById("next-btn");
  const restartBtn = document.getElementById("restart-btn");
  const choiceButtons = Array.from(document.querySelectorAll(".btn-choice"));

  function isValidChoice(value) {
    return CHOICES.includes(value);
  }

  function getComputerChoice() {
    const index = Math.floor(Math.random() * CHOICES.length);
    return CHOICES[index];
  }

  function judgeRound(playerChoice, computerChoice) {
    if (!isValidChoice(playerChoice) || !isValidChoice(computerChoice)) {
      return null;
    }
    if (playerChoice === computerChoice) {
      return "무승부";
    }
    return WIN_MAP[playerChoice] === computerChoice ? "승리" : "패배";
  }

  function getFinalSummary() {
    let outcome = "최종 무승부";
    let statusClass = "is-draw";

    if (game.wins > game.losses) {
      outcome = "최종 승리";
      statusClass = "is-win";
    } else if (game.wins < game.losses) {
      outcome = "최종 패배";
      statusClass = "is-loss";
    }

    return {
      text: `${outcome}! (${game.wins}승 ${game.losses}패 ${game.draws}무)`,
      statusClass,
    };
  }

  function resetRoundData() {
    game.playerChoice = null;
    game.computerChoice = null;
    game.result = "";
  }

  function resetGameData() {
    game.round = 1;
    game.wins = 0;
    game.losses = 0;
    game.draws = 0;
    resetRoundData();
  }

  function render() {
    const isReady = game.state === "ready";
    startScreen.hidden = !isReady;
    gameScreen.hidden = isReady;

    roundDisplay.textContent = `${game.round} / ${TOTAL_ROUNDS}`;
    winsCount.textContent = String(game.wins);
    lossesCount.textContent = String(game.losses);
    drawsCount.textContent = String(game.draws);

    if (game.playerChoice) {
      playerChoiceDisplay.innerHTML = CHOICE_SVGS[game.playerChoice];
      playerChoiceDisplay.setAttribute("aria-label", game.playerChoice);
    } else {
      playerChoiceDisplay.textContent = "?";
      playerChoiceDisplay.removeAttribute("aria-label");
    }

    if (game.computerChoice) {
      computerChoiceDisplay.innerHTML = CHOICE_SVGS[game.computerChoice];
      computerChoiceDisplay.setAttribute("aria-label", game.computerChoice);
    } else {
      computerChoiceDisplay.textContent = "?";
      computerChoiceDisplay.removeAttribute("aria-label");
    }

    const canChoose = game.state === "choosing";
    choiceButtons.forEach((btn) => {
      btn.disabled = !canChoose;
    });
    nextBtn.disabled = game.state !== "review";
    restartBtn.disabled = game.state !== "finished";

    resultDisplay.classList.remove("is-win", "is-loss", "is-draw");

    if (game.state === "choosing") {
      resultDisplay.textContent = "가위, 바위, 보를 선택하세요!";
    } else if (game.state === "review") {
      resultDisplay.textContent = `${game.round}라운드 결과: ${game.result}`;
      if (game.result === "승리") resultDisplay.classList.add("is-win");
      if (game.result === "패배") resultDisplay.classList.add("is-loss");
      if (game.result === "무승부") resultDisplay.classList.add("is-draw");
    } else if (game.state === "finished") {
      const summary = getFinalSummary();
      resultDisplay.textContent = `${game.round}라운드 ${game.result} · ${summary.text}`;
      resultDisplay.classList.add(summary.statusClass);
    } else {
      resultDisplay.textContent = "";
    }
  }

  function startGame() {
    if (game.state !== "ready") return;
    resetGameData();
    game.state = "choosing";
    render();
  }

  function handlePlayerChoice(choice) {
    if (game.state !== "choosing") return;
    if (!isValidChoice(choice)) return;

    game.state = "judging";
    render();

    const computer = getComputerChoice();
    const outcome = judgeRound(choice, computer);
    if (outcome === null) {
      game.state = "choosing";
      render();
      return;
    }

    game.playerChoice = choice;
    game.computerChoice = computer;
    game.result = outcome;

    if (outcome === "승리") game.wins += 1;
    else if (outcome === "패배") game.losses += 1;
    else game.draws += 1;

    game.state = game.round < TOTAL_ROUNDS ? "review" : "finished";
    render();
  }

  function nextRound() {
    if (game.state !== "review" || game.round >= TOTAL_ROUNDS) return;
    game.round += 1;
    resetRoundData();
    game.state = "choosing";
    render();
  }

  function restartGame() {
    if (game.state !== "finished") return;
    resetGameData();
    game.state = "choosing";
    render();
  }

  startBtn.addEventListener("click", startGame);
  nextBtn.addEventListener("click", nextRound);
  restartBtn.addEventListener("click", restartGame);

  choiceButtons.forEach((btn) => {
    const graphicEl = btn.querySelector(".choice-graphic");
    const choice = btn.dataset.choice;
    if (graphicEl && CHOICE_SVGS[choice]) {
      graphicEl.innerHTML = CHOICE_SVGS[choice];
    }
    btn.addEventListener("click", () => {
      handlePlayerChoice(choice);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.repeat) return;

    if (game.state === "choosing") {
      if (event.key === "1") {
        handlePlayerChoice("가위");
        return;
      }
      if (event.key === "2") {
        handlePlayerChoice("바위");
        return;
      }
      if (event.key === "3") {
        handlePlayerChoice("보");
        return;
      }
    }

    if (event.key === "Enter" || event.key === " ") {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "BUTTON" || activeTag === "A") {
        return;
      }
      event.preventDefault();
      if (game.state === "ready") startGame();
      else if (game.state === "review") nextRound();
      else if (game.state === "finished") restartGame();
    }
  });

  render();
})();
