(() => {
  "use strict";

  const COLS = 10;
  const ROWS = 22;
  const VISIBLE_START = 2;
  const CELL_SIZE = 30;
  const GARBAGE_ID = 8;

  const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];
  const PIECE_IDS = { I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7 };
  const COLORS = {
    1: "#22d3ee", // I
    2: "#facc15", // O
    3: "#c084fc", // T
    4: "#4ade80", // S
    5: "#fb7185", // Z
    6: "#60a5fa", // J
    7: "#fb923c", // L
    8: "#64748b", // Garbage
  };

  const SHAPES = {
    I: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    O: [
      [2, 2],
      [2, 2],
    ],
    T: [
      [0, 3, 0],
      [3, 3, 3],
      [0, 0, 0],
    ],
    S: [
      [0, 4, 4],
      [4, 4, 0],
      [0, 0, 0],
    ],
    Z: [
      [5, 5, 0],
      [0, 5, 5],
      [0, 0, 0],
    ],
    J: [
      [6, 0, 0],
      [6, 6, 6],
      [0, 0, 0],
    ],
    L: [
      [0, 0, 7],
      [7, 7, 7],
      [0, 0, 0],
    ],
  };

  const WALL_KICK_OFFSETS = [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [-2, 0],
    [2, 0],
    [-1, -1],
    [1, -1],
  ];

  const DIFFICULTY_LABELS = {
    0: "입문 (매우 쉬움)",
    10: "초보 1",
    20: "초보 2",
    30: "보통 1",
    40: "보통 2",
    50: "중수",
    60: "숙련 1",
    70: "숙련 2",
    80: "고수",
    90: "마스터",
    100: "최강 (한계 난이도)",
  };

  function rotateMatrixCW(matrix) {
    const n = matrix.length;
    const res = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        res[c][n - 1 - r] = matrix[r][c];
      }
    }
    return res;
  }

  function createEmptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function cloneGrid(grid) {
    return grid.map((row) => [...row]);
  }

  class PlayerBoard {
    constructor(isAI = false) {
      this.isAI = isAI;
      this.reset();
    }

    reset() {
      this.grid = createEmptyGrid();
      this.bag = [];
      this.nextQueue = [];
      this.holdPiece = null;
      this.canHold = true;
      this.garbageQueue = [];
      this.score = 0;
      this.lines = 0;
      this.comboCount = 0;
      this.isBackToBack = false;
      this.isTopOut = false;
      this.activePiece = null;
      this.fillNextQueue();
      this.spawnNextPiece();
    }

    refillBag() {
      const bag = [...PIECE_TYPES];
      for (let i = bag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.bag.push(...bag);
    }

    fillNextQueue() {
      while (this.nextQueue.length < 5) {
        if (this.bag.length === 0) this.refillBag();
        this.nextQueue.push(this.bag.shift());
      }
    }

    createPiece(type) {
      const matrix = SHAPES[type].map((row) => [...row]);
      const startX = Math.floor((COLS - matrix[0].length) / 2);
      return {
        type,
        x: startX,
        y: 0,
        rotation: 0,
        matrix,
      };
    }

    spawnNextPiece() {
      this.fillNextQueue();
      const type = this.nextQueue.shift();
      this.fillNextQueue();
      this.activePiece = this.createPiece(type);
      this.canHold = true;
      if (!this.isValidPosition(this.activePiece.matrix, this.activePiece.x, this.activePiece.y)) {
        this.isTopOut = true;
      }
    }

    isValidPosition(matrix, offsetX, offsetY, grid = this.grid) {
      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (!matrix[r][c]) continue;
          const x = offsetX + c;
          const y = offsetY + r;
          if (x < 0 || x >= COLS || y >= ROWS) return false;
          if (y >= 0 && grid[y][x] !== 0) return false;
        }
      }
      return true;
    }

    move(dx, dy) {
      if (!this.activePiece || this.isTopOut) return false;
      const nx = this.activePiece.x + dx;
      const ny = this.activePiece.y + dy;
      if (this.isValidPosition(this.activePiece.matrix, nx, ny)) {
        this.activePiece.x = nx;
        this.activePiece.y = ny;
        return true;
      }
      return false;
    }

    rotateCW() {
      if (!this.activePiece || this.isTopOut) return false;
      const rotated = rotateMatrixCW(this.activePiece.matrix);
      for (const [kx, ky] of WALL_KICK_OFFSETS) {
        const nx = this.activePiece.x + kx;
        const ny = this.activePiece.y + ky;
        if (this.isValidPosition(rotated, nx, ny)) {
          this.activePiece.matrix = rotated;
          this.activePiece.x = nx;
          this.activePiece.y = ny;
          this.activePiece.rotation = (this.activePiece.rotation + 1) % 4;
          return true;
        }
      }
      return false;
    }

    getGhostY() {
      if (!this.activePiece) return 0;
      let y = this.activePiece.y;
      while (this.isValidPosition(this.activePiece.matrix, this.activePiece.x, y + 1)) {
        y += 1;
      }
      return y;
    }

    hold() {
      if (!this.activePiece || !this.canHold || this.isTopOut) return false;
      const currentType = this.activePiece.type;
      if (this.holdPiece === null) {
        this.holdPiece = currentType;
        this.spawnNextPiece();
      } else {
        const swapType = this.holdPiece;
        this.holdPiece = currentType;
        this.activePiece = this.createPiece(swapType);
        if (!this.isValidPosition(this.activePiece.matrix, this.activePiece.x, this.activePiece.y)) {
          this.isTopOut = true;
        }
      }
      this.canHold = false;
      return true;
    }

    hardDrop(onLockCallback) {
      if (!this.activePiece || this.isTopOut) return;
      const startY = this.activePiece.y;
      const targetY = this.getGhostY();
      this.score += (targetY - startY) * 2;
      this.activePiece.y = targetY;
      this.lockPiece(onLockCallback);
    }

    getTotalGarbageLines() {
      return this.garbageQueue.reduce((sum, item) => sum + item.lines, 0);
    }

    addGarbageToQueue(lines, holeCol) {
      if (lines <= 0) return;
      this.garbageQueue.push({ lines, holeCol });
    }

    applyPendingGarbage() {
      let remainingToApply = 8;
      while (this.garbageQueue.length > 0 && remainingToApply > 0) {
        const front = this.garbageQueue[0];
        const take = Math.min(front.lines, remainingToApply);
        for (let i = 0; i < take; i += 1) {
          this.grid.shift();
          const newRow = Array(COLS).fill(GARBAGE_ID);
          newRow[front.holeCol] = 0;
          this.grid.push(newRow);
        }
        front.lines -= take;
        remainingToApply -= take;
        if (front.lines <= 0) {
          this.garbageQueue.shift();
        }
      }
    }

    lockPiece(onAttack) {
      if (!this.activePiece) return;
      const { matrix, x, y } = this.activePiece;
      let lockedAboveVisible = false;

      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (!matrix[r][c]) continue;
          const gx = x + c;
          const gy = y + r;
          if (gy < VISIBLE_START) lockedAboveVisible = true;
          if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
            this.grid[gy][gx] = matrix[r][c];
          }
        }
      }

      if (lockedAboveVisible) {
        this.isTopOut = true;
        return;
      }

      // 줄 삭제
      let cleared = 0;
      for (let r = ROWS - 1; r >= 0; r -= 1) {
        if (this.grid[r].every((cell) => cell !== 0)) {
          this.grid.splice(r, 1);
          this.grid.unshift(Array(COLS).fill(0));
          cleared += 1;
          r += 1;
        }
      }

      let attack = 0;
      let popupLabel = "";

      if (cleared > 0) {
        this.lines += cleared;
        this.comboCount += 1;
        const basePoints = [0, 100, 300, 500, 800][cleared] || 800;
        const baseAttack = [0, 0, 1, 2, 4][cleared] || 4;
        attack = baseAttack;

        if (cleared === 4) {
          if (this.isBackToBack) {
            attack += 1;
            popupLabel = "B2B TETRIS!";
          } else {
            popupLabel = "TETRIS!";
          }
          this.isBackToBack = true;
        } else {
          this.isBackToBack = false;
          popupLabel = ["", "SINGLE", "DOUBLE!", "TRIPLE!"][cleared];
        }

        if (this.comboCount >= 2) {
          const comboBonus = Math.min(4, Math.floor(this.comboCount / 2));
          attack += comboBonus;
          popupLabel = `${this.comboCount} COMBO! ${popupLabel}`.trim();
        }

        this.score += basePoints + this.comboCount * 50;

        // 상쇄(Counter) 처리
        let countered = false;
        while (attack > 0 && this.garbageQueue.length > 0) {
          const front = this.garbageQueue[0];
          const cancel = Math.min(attack, front.lines);
          front.lines -= cancel;
          attack -= cancel;
          countered = true;
          if (front.lines <= 0) this.garbageQueue.shift();
        }

        if (countered && !popupLabel.includes("COMBO")) {
          popupLabel = `COUNTER! ${popupLabel}`.trim();
        }

        if (attack > 0 && onAttack) {
          onAttack(attack, popupLabel);
        } else if (popupLabel && onAttack) {
          onAttack(0, popupLabel);
        }
      } else {
        this.comboCount = 0;
        if (this.garbageQueue.length > 0) {
          this.applyPendingGarbage();
        }
      }

      this.spawnNextPiece();
    }

    isInDanger() {
      if (this.getTotalGarbageLines() >= 4) return true;
      for (let r = VISIBLE_START; r < VISIBLE_START + 4; r += 1) {
        if (this.grid[r].some((cell) => cell !== 0)) return true;
      }
      return false;
    }
  }

  class AIController {
    constructor(board, onAttack) {
      this.board = board;
      this.onAttack = onAttack;
      this.actionQueue = [];
      this.accumulator = 0;
      this.currentPieceRef = null;
    }

    getParams(difficulty) {
      // difficulty: 0 ~ 100
      const d = Math.max(0, Math.min(100, difficulty));
      // 액션 간격: 0 -> 520ms, 50 -> 190ms, 100 -> 38ms
      const actionInterval = Math.round(520 * Math.pow(0.073, d / 100));
      // 실수 확률: 0 -> 0.58, 50 -> 0.14, 100 -> 0
      const mistakeRate = d >= 95 ? 0 : Math.max(0, 0.58 * Math.pow(1 - d / 100, 1.8));
      const useHold = d >= 60;
      return { actionInterval, mistakeRate, useHold, difficulty: d };
    }

    evaluateGrid(grid, clearedLines, difficulty) {
      let holes = 0;
      let aggregateHeight = 0;
      let bumpiness = 0;
      const heights = Array(COLS).fill(0);

      for (let c = 0; c < COLS; c += 1) {
        let foundBlock = false;
        for (let r = 0; r < ROWS; r += 1) {
          if (grid[r][c] !== 0) {
            if (!foundBlock) {
              heights[c] = ROWS - r;
              aggregateHeight += heights[c];
              foundBlock = true;
            }
          } else if (foundBlock) {
            holes += 1;
          }
        }
      }

      for (let c = 0; c < COLS - 1; c += 1) {
        bumpiness += Math.abs(heights[c] - heights[c + 1]);
      }

      // 난이도 80 이상에서는 테트리스(4줄) 보상 강화
      const lineWeights =
        difficulty >= 80
          ? [0, 0.35, 2.2, 5.2, 13.0]
          : [0, 0.5, 2.0, 4.5, 10.0];
      const lineScore = lineWeights[clearedLines] || 0;

      return lineScore - 0.75 * holes - 0.51 * aggregateHeight - 0.18 * bumpiness;
    }

    simulatePlacements(pieceType, difficulty) {
      const candidates = [];
      let matrix = SHAPES[pieceType].map((r) => [...r]);

      for (let rot = 0; rot < 4; rot += 1) {
        for (let x = -2; x < COLS; x += 1) {
          if (!this.board.isValidPosition(matrix, x, 0)) continue;
          let y = 0;
          while (this.board.isValidPosition(matrix, x, y + 1)) {
            y += 1;
          }
          const simGrid = cloneGrid(this.board.grid);
          let aboveTop = false;
          for (let r = 0; r < matrix.length; r += 1) {
            for (let c = 0; c < matrix[r].length; c += 1) {
              if (!matrix[r][c]) continue;
              const gy = y + r;
              const gx = x + c;
              if (gy < VISIBLE_START) aboveTop = true;
              if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
                simGrid[gy][gx] = matrix[r][c];
              }
            }
          }
          if (aboveTop) continue;

          let cleared = 0;
          for (let r = ROWS - 1; r >= 0; r -= 1) {
            if (simGrid[r].every((cell) => cell !== 0)) {
              simGrid.splice(r, 1);
              simGrid.unshift(Array(COLS).fill(0));
              cleared += 1;
              r += 1;
            }
          }

          const score = this.evaluateGrid(simGrid, cleared, difficulty);
          candidates.push({ x, rot, score });
        }
        matrix = rotateMatrixCW(matrix);
      }

      candidates.sort((a, b) => b.score - a.score);
      return candidates;
    }

    planMove(difficulty) {
      const piece = this.board.activePiece;
      if (!piece) return;

      const params = this.getParams(difficulty);
      let candidates = this.simulatePlacements(piece.type, difficulty);
      let shouldHold = false;

      if (params.useHold && this.board.canHold) {
        const altType = this.board.holdPiece || this.board.nextQueue[0];
        if (altType) {
          const altCandidates = this.simulatePlacements(altType, difficulty);
          const bestCurrent = candidates[0]?.score ?? -Infinity;
          const bestAlt = altCandidates[0]?.score ?? -Infinity;
          if (bestAlt > bestCurrent + 0.6) {
            shouldHold = true;
            candidates = altCandidates;
          }
        }
      }

      if (candidates.length === 0) {
        this.actionQueue = ["DROP"];
        return;
      }

      let chosen = candidates[0];
      if (candidates.length > 1 && Math.random() < params.mistakeRate) {
        const pickIndex = Math.min(
          candidates.length - 1,
          1 + Math.floor(Math.random() * Math.min(3, candidates.length - 1))
        );
        chosen = candidates[pickIndex];
      }

      const actions = [];
      if (shouldHold) {
        actions.push("HOLD");
      }
      for (let i = 0; i < chosen.rot; i += 1) {
        actions.push("ROTATE");
      }
      const startX = Math.floor(
        (COLS - SHAPES[shouldHold ? (this.board.holdPiece || this.board.nextQueue[0]) : piece.type][0].length) / 2
      );
      const dx = chosen.x - startX;
      for (let i = 0; i < Math.abs(dx); i += 1) {
        actions.push(dx < 0 ? "LEFT" : "RIGHT");
      }
      actions.push("DROP");
      this.actionQueue = actions;
    }

    update(dt, difficulty) {
      if (!this.board.activePiece || this.board.isTopOut) return;

      if (this.currentPieceRef !== this.board.activePiece) {
        this.currentPieceRef = this.board.activePiece;
        this.planMove(difficulty);
      }

      const { actionInterval } = this.getParams(difficulty);
      this.accumulator += dt;

      while (this.accumulator >= actionInterval) {
        this.accumulator -= actionInterval;
        if (this.actionQueue.length === 0) {
          this.planMove(difficulty);
        }
        const action = this.actionQueue.shift();
        if (!action) break;

        if (action === "HOLD") {
          this.board.hold();
          this.currentPieceRef = this.board.activePiece;
        } else if (action === "ROTATE") {
          this.board.rotateCW();
        } else if (action === "LEFT") {
          this.board.move(-1, 0);
        } else if (action === "RIGHT") {
          this.board.move(1, 0);
        } else if (action === "DROP") {
          this.board.hardDrop(this.onAttack);
          this.currentPieceRef = this.board.activePiece;
          break;
        }
      }
    }
  }

  // DOM 요소
  const titleScreen = document.getElementById("title-screen");
  const gameWrapper = document.getElementById("game-wrapper");
  const touchControls = document.getElementById("touch-controls");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const countdownModal = document.getElementById("countdown-modal");
  const pauseModal = document.getElementById("pause-modal");
  const gameoverModal = document.getElementById("gameover-modal");

  const timerDisplay = document.getElementById("timer-display");
  const difficultyDisplay = document.getElementById("difficulty-display");
  const aiBoardDiff = document.getElementById("ai-board-diff");
  const selectedDiffDesc = document.getElementById("selected-diff-desc");
  const diffButtons = Array.from(document.querySelectorAll(".btn-diff"));
  const liveDiffBar = document.getElementById("live-diff-bar");
  const liveDiffButtons = Array.from(document.querySelectorAll(".btn-live-diff"));
  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const restartMatchBtn = document.getElementById("restart-match-btn");
  const backTitleBtn = document.getElementById("back-title-btn");
  const rematchBtn = document.getElementById("rematch-btn");
  const gameoverTitleBtn = document.getElementById("gameover-title-btn");
  const countdownText = document.getElementById("countdown-text");
  const gameoverTitle = document.getElementById("gameover-title");
  const gameoverSummary = document.getElementById("gameover-summary");

  const playerCanvas = document.getElementById("player-canvas");
  const aiCanvas = document.getElementById("ai-canvas");
  const playerCtx = playerCanvas.getContext("2d");
  const aiCtx = aiCanvas.getContext("2d");

  const playerHoldCtx = document.getElementById("player-hold-canvas").getContext("2d");
  const playerNextCtx = document.getElementById("player-next-canvas").getContext("2d");
  const playerNextMobileCtx = document.getElementById("player-next-mobile-canvas").getContext("2d");
  const aiHoldCtx = document.getElementById("ai-hold-canvas").getContext("2d");
  const aiNextCtx = document.getElementById("ai-next-canvas").getContext("2d");

  const playerScoreEl = document.getElementById("player-score");
  const playerLinesEl = document.getElementById("player-lines");
  const playerComboEl = document.getElementById("player-combo");
  const aiScoreEl = document.getElementById("ai-score");
  const aiLinesEl = document.getElementById("ai-lines");
  const aiComboEl = document.getElementById("ai-combo");

  const playerGarbageFill = document.getElementById("player-garbage-fill");
  const playerGarbageCount = document.getElementById("player-garbage-count");
  const aiGarbageFill = document.getElementById("ai-garbage-fill");
  const aiGarbageCount = document.getElementById("ai-garbage-count");
  const playerBoardFrame = document.getElementById("player-board-frame");
  const aiBoardFrame = document.getElementById("ai-board-frame");
  const playerPopup = document.getElementById("player-popup");
  const aiPopup = document.getElementById("ai-popup");

  // 게임 매니저 상태
  let state = "TITLE"; // TITLE | COUNTDOWN | PLAYING | PAUSED | GAME_OVER
  let baseDifficulty = 20;
  let scoreOffsetAtDiffChange = 0;
  let aiResetBonus = 0;
  let elapsedMs = 0;
  let gravityTimer = 0;
  let lastFrameTime = 0;
  let rafId = null;
  let countdownTimerId = null;

  const playerBoard = new PlayerBoard(false);
  const aiBoard = new PlayerBoard(true);

  function showPopup(el, text) {
    if (!text) return;
    el.textContent = text;
    el.classList.add("is-visible");
    window.setTimeout(() => {
      el.classList.remove("is-visible");
    }, 850);
  }

  const aiController = new AIController(aiBoard, (attack, label) => {
    if (label) showPopup(aiPopup, label);
    if (attack > 0) {
      playerBoard.addGarbageToQueue(attack, Math.floor(Math.random() * COLS));
    }
  });

  function handlePlayerAttack(attack, label) {
    if (label) showPopup(playerPopup, label);
    if (attack > 0) {
      aiBoard.addGarbageToQueue(attack, Math.floor(Math.random() * COLS));
    }
  }

  function getEffectiveDifficulty() {
    // 기준 점수 이후 1,000점당 +5씩, AI 초기화 시 +5씩 난이도 상승 (최대 100)
    const gained = Math.max(0, playerBoard.score - scoreOffsetAtDiffChange);
    const scoreBonus = Math.floor(gained / 1000) * 5;
    return Math.min(100, baseDifficulty + scoreBonus + aiResetBonus);
  }

  function syncDifficultyUI(effDiff) {
    const snapped = Math.floor(effDiff / 10) * 10;
    liveDiffButtons.forEach((btn) => {
      btn.classList.toggle("is-selected", Number(btn.dataset.diff) === snapped);
    });
  }

  function drawCell(ctx, x, y, colorId, size = CELL_SIZE, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS[colorId] || "#94a3b8";
    ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3);
    ctx.restore();
  }

  function drawBoard(ctx, board, showGhost = true) {
    ctx.clearRect(0, 0, COLS * CELL_SIZE, (ROWS - VISIBLE_START) * CELL_SIZE);

    // 격자선
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c += 1) {
      ctx.beginPath();
      ctx.moveTo(c * CELL_SIZE, 0);
      ctx.lineTo(c * CELL_SIZE, (ROWS - VISIBLE_START) * CELL_SIZE);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS - VISIBLE_START; r += 1) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL_SIZE);
      ctx.lineTo(COLS * CELL_SIZE, r * CELL_SIZE);
      ctx.stroke();
    }

    // 고정된 블록
    for (let r = VISIBLE_START; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const val = board.grid[r][c];
        if (val !== 0) {
          drawCell(ctx, c, r - VISIBLE_START, val);
        }
      }
    }

    if (!board.activePiece) return;

    // 고스트 블록
    if (showGhost) {
      const ghostY = board.getGhostY();
      const { matrix, x } = board.activePiece;
      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (!matrix[r][c]) continue;
          const gy = ghostY + r - VISIBLE_START;
          if (gy >= 0) {
            drawCell(ctx, x + c, gy, matrix[r][c], CELL_SIZE, 0.25);
          }
        }
      }
    }

    // 활성 블록
    const { matrix, x, y } = board.activePiece;
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) continue;
        const py = y + r - VISIBLE_START;
        if (py >= 0) {
          drawCell(ctx, x + c, py, matrix[r][c]);
        }
      }
    }
  }

  function drawMiniPiece(ctx, type, offsetY = 0) {
    if (!type) return;
    const matrix = SHAPES[type];
    const size = 18;
    const w = matrix[0].length * size;
    const h = matrix.length * size;
    const startX = (96 - w) / 2;
    const startY = offsetY + (72 - h) / 2;

    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) continue;
        ctx.fillStyle = COLORS[PIECE_IDS[type]];
        ctx.fillRect(startX + c * size + 1, startY + r * size + 1, size - 2, size - 2);
      }
    }
  }

  function drawHoldAndNext(board, holdCtx, nextCtx, nextMobileCtx = null) {
    holdCtx.clearRect(0, 0, 96, 72);
    drawMiniPiece(holdCtx, board.holdPiece, 0);

    nextCtx.clearRect(0, 0, 96, 216);
    for (let i = 0; i < 3; i += 1) {
      drawMiniPiece(nextCtx, board.nextQueue[i], i * 72);
    }

    if (nextMobileCtx) {
      nextMobileCtx.clearRect(0, 0, 96, 144);
      for (let i = 0; i < 2; i += 1) {
        drawMiniPiece(nextMobileCtx, board.nextQueue[i], i * 72);
      }
    }
  }

  function renderAll() {
    drawBoard(playerCtx, playerBoard, true);
    drawBoard(aiCtx, aiBoard, false);

    drawHoldAndNext(playerBoard, playerHoldCtx, playerNextCtx, playerNextMobileCtx);
    drawHoldAndNext(aiBoard, aiHoldCtx, aiNextCtx);

    playerScoreEl.textContent = playerBoard.score.toLocaleString();
    playerLinesEl.textContent = String(playerBoard.lines);
    playerComboEl.textContent = String(playerBoard.comboCount);

    aiScoreEl.textContent = aiBoard.score.toLocaleString();
    aiLinesEl.textContent = String(aiBoard.lines);
    aiComboEl.textContent = String(aiBoard.comboCount);

    const pGarbage = playerBoard.getTotalGarbageLines();
    const aGarbage = aiBoard.getTotalGarbageLines();
    playerGarbageCount.textContent = String(pGarbage);
    aiGarbageCount.textContent = String(aGarbage);
    playerGarbageFill.style.height = `${Math.min(100, pGarbage * 10)}%`;
    aiGarbageFill.style.height = `${Math.min(100, aGarbage * 10)}%`;

    playerBoardFrame.classList.toggle("is-danger", playerBoard.isInDanger());
    aiBoardFrame.classList.toggle("is-danger", aiBoard.isInDanger());

    const totalSec = Math.floor(elapsedMs / 1000);
    const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const sec = String(totalSec % 60).padStart(2, "0");
    timerDisplay.textContent = `${min}:${sec}`;

    const effDiff = getEffectiveDifficulty();
    difficultyDisplay.textContent = String(effDiff);
    aiBoardDiff.textContent = String(effDiff);
    syncDifficultyUI(effDiff);
  }

  function updateModalVisibility() {
    titleScreen.hidden = state !== "TITLE";
    const inGame = state !== "TITLE";
    liveDiffBar.hidden = !inGame;
    gameWrapper.hidden = !inGame;
    touchControls.hidden = state !== "PLAYING";
    pauseBtn.disabled = state !== "PLAYING" && state !== "PAUSED";

    const showModal = state === "COUNTDOWN" || state === "PAUSED" || state === "GAME_OVER";
    modalBackdrop.hidden = !showModal;
    countdownModal.hidden = state !== "COUNTDOWN";
    pauseModal.hidden = state !== "PAUSED";
    gameoverModal.hidden = state !== "GAME_OVER";
  }

  function endGame(playerWon) {
    state = "GAME_OVER";
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    gameoverTitle.textContent = playerWon ? "승리! (YOU WIN)" : "패배... (AI WIN)";
    gameoverTitle.style.color = playerWon ? "var(--color-win)" : "var(--color-loss)";
    gameoverSummary.textContent = `내 점수 ${playerBoard.score.toLocaleString()}점 (${playerBoard.lines}줄) · 최종 AI 난이도 ${getEffectiveDifficulty()}`;
    updateModalVisibility();
  }

  function gameLoop(timestamp) {
    if (state !== "PLAYING") return;
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min(100, timestamp - lastFrameTime);
    lastFrameTime = timestamp;

    elapsedMs += dt;
    gravityTimer += dt;

    // 플레이어 중력 (점수 올라갈수록 살짝 빨라짐, 기본 800ms -> 최소 220ms)
    const gravityInterval = Math.max(220, 800 - Math.floor(playerBoard.score / 500) * 35);
    if (gravityTimer >= gravityInterval) {
      gravityTimer = 0;
      if (!playerBoard.move(0, 1)) {
        playerBoard.lockPiece(handlePlayerAttack);
      }
    }

    // AI 업데이트 (점진적 난이도)
    const effDiff = getEffectiveDifficulty();
    aiController.update(dt, effDiff);

    // DAS / ARR 키 반복 처리
    processHeldKeys(dt);

    renderAll();

    if (playerBoard.isTopOut) {
      endGame(false);
      return;
    }
    if (aiBoard.isTopOut) {
      aiResetBonus += 5;
      aiBoard.reset();
      aiController.actionQueue = [];
      aiController.accumulator = 0;
      aiController.currentPieceRef = aiBoard.activePiece;
      showPopup(aiPopup, `AI LV +5 (${getEffectiveDifficulty()})`);
      renderAll();
    }

    rafId = requestAnimationFrame(gameLoop);
  }

  function startMatch() {
    if (countdownTimerId) {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    playerBoard.reset();
    aiBoard.reset();
    aiController.actionQueue = [];
    aiController.accumulator = 0;
    aiController.currentPieceRef = aiBoard.activePiece;
    scoreOffsetAtDiffChange = 0;
    aiResetBonus = 0;
    elapsedMs = 0;
    gravityTimer = 0;
    lastFrameTime = 0;

    state = "COUNTDOWN";
    updateModalVisibility();
    renderAll();

    let count = 3;
    countdownText.textContent = String(count);
    countdownTimerId = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        countdownText.textContent = String(count);
      } else if (count === 0) {
        countdownText.textContent = "GO!";
      } else {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
        state = "PLAYING";
        lastFrameTime = 0;
        updateModalVisibility();
        rafId = requestAnimationFrame(gameLoop);
      }
    }, 700);
  }

  function togglePause() {
    if (state === "PLAYING") {
      state = "PAUSED";
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      updateModalVisibility();
    } else if (state === "PAUSED") {
      state = "PLAYING";
      lastFrameTime = 0;
      updateModalVisibility();
      rafId = requestAnimationFrame(gameLoop);
    }
  }

  function returnToTitle() {
    if (countdownTimerId) {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    state = "TITLE";
    updateModalVisibility();
  }

  // 입력 (DAS 150ms / ARR 40ms)
  const DAS = 150;
  const ARR = 40;
  const heldKeys = new Map();

  function triggerMoveAction(code) {
    if (state !== "PLAYING") return;
    if (code === "ArrowLeft") playerBoard.move(-1, 0);
    else if (code === "ArrowRight") playerBoard.move(1, 0);
    else if (code === "ArrowDown") {
      if (playerBoard.move(0, 1)) {
        playerBoard.score += 1;
        gravityTimer = 0;
      }
    }
  }

  function processHeldKeys(dt) {
    for (const [code, info] of heldKeys.entries()) {
      info.elapsed += dt;
      if (!info.dasPassed) {
        if (info.elapsed >= DAS) {
          info.dasPassed = true;
          info.elapsed -= DAS;
          triggerMoveAction(code);
        }
      } else if (info.elapsed >= ARR) {
        info.elapsed -= ARR;
        triggerMoveAction(code);
      }
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.code === "KeyP") {
      if (state === "PLAYING" || state === "PAUSED") {
        togglePause();
      }
      return;
    }

    if (state !== "PLAYING") return;

    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "ArrowDown") {
      triggerMoveAction(e.code);
      heldKeys.set(e.code, { elapsed: 0, dasPassed: false });
    } else if (e.code === "ArrowUp" || e.code === "KeyX") {
      playerBoard.rotateCW();
    } else if (e.code === "Space") {
      playerBoard.hardDrop(handlePlayerAttack);
      gravityTimer = 0;
    } else if (e.code === "KeyC" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      playerBoard.hold();
    }
  });

  document.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
  });

  // 모바일 터치 바인딩
  function bindTouchHold(btnId, code) {
    const btn = document.getElementById(btnId);
    const start = (e) => {
      e.preventDefault();
      if (state !== "PLAYING") return;
      triggerMoveAction(code);
      heldKeys.set(code, { elapsed: 0, dasPassed: false });
    };
    const end = (e) => {
      e.preventDefault();
      heldKeys.delete(code);
    };
    btn.addEventListener("touchstart", start, { passive: false });
    btn.addEventListener("touchend", end, { passive: false });
    btn.addEventListener("touchcancel", end, { passive: false });
    btn.addEventListener("mousedown", start);
    btn.addEventListener("mouseup", end);
    btn.addEventListener("mouseleave", end);
  }

  function bindTouchTap(btnId, handler) {
    const btn = document.getElementById(btnId);
    const onTap = (e) => {
      e.preventDefault();
      if (state !== "PLAYING") return;
      handler();
    };
    btn.addEventListener("touchstart", onTap, { passive: false });
    btn.addEventListener("mousedown", onTap);
  }

  bindTouchHold("touch-left", "ArrowLeft");
  bindTouchHold("touch-right", "ArrowRight");
  bindTouchHold("touch-down", "ArrowDown");
  bindTouchTap("touch-drop", () => {
    playerBoard.hardDrop(handlePlayerAttack);
    gravityTimer = 0;
  });
  bindTouchTap("touch-rotate", () => playerBoard.rotateCW());
  bindTouchTap("touch-hold", () => playerBoard.hold());

  // 난이도 선택 버튼 (0 ~ 100, 10 단위)
  function applyDifficultySelection(newDiff) {
    baseDifficulty = newDiff;
    diffButtons.forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.diff) === newDiff));
    const label = DIFFICULTY_LABELS[baseDifficulty] || "";
    selectedDiffDesc.innerHTML = `선택된 시작 난이도: <strong>${baseDifficulty}</strong> (${label} · 점수 상승 시 자동 강화)`;
    difficultyDisplay.textContent = String(baseDifficulty);
  }

  diffButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyDifficultySelection(Number(btn.dataset.diff));
    });
  });

  liveDiffButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextDiff = Number(btn.dataset.diff);
      scoreOffsetAtDiffChange = playerBoard.score;
      aiResetBonus = 0;
      applyDifficultySelection(nextDiff);
      aiController.actionQueue = [];
      aiController.planMove(nextDiff);
      renderAll();
      btn.blur();
    });
  });

  startBtn.addEventListener("click", startMatch);
  pauseBtn.addEventListener("click", togglePause);
  resumeBtn.addEventListener("click", togglePause);
  restartMatchBtn.addEventListener("click", startMatch);
  backTitleBtn.addEventListener("click", returnToTitle);
  rematchBtn.addEventListener("click", startMatch);
  gameoverTitleBtn.addEventListener("click", returnToTitle);

  updateModalVisibility();
})();
