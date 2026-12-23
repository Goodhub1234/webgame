(() => {
  "use strict";

  const RECENT_KEY = "web_arcade_recent_v1";
  const BLACKJACK_KEY = "edu_blackjack_stats_v1";

  const filterButtons = Array.from(document.querySelectorAll(".btn-filter"));
  const gameCards = Array.from(document.querySelectorAll(".game-card"));
  const playLinks = Array.from(document.querySelectorAll(".btn-play"));
  const recentGameName = document.getElementById("recent-game-name");
  const blackjackBankrollBadge = document.getElementById("blackjack-bankroll-badge");

  function loadRecentGame() {
    try {
      const recentTitle = localStorage.getItem(RECENT_KEY);
      if (recentTitle) {
        recentGameName.textContent = recentTitle;
      }
    } catch {
      // localStorage 비활성 환경 무시
    }
  }

  function loadBlackjackBankroll() {
    try {
      const raw = localStorage.getItem(BLACKJACK_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.bankroll === "number") {
        blackjackBankrollBadge.textContent = `보유 잔고 ${parsed.bankroll.toLocaleString()}`;
      }
    } catch {
      // localStorage 손상/비활성 무시
    }
  }

  function applyFilter(category) {
    filterButtons.forEach((btn) => {
      const isSelected = btn.dataset.category === category;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });

    gameCards.forEach((card) => {
      const matches = category === "all" || card.dataset.category === category;
      card.hidden = !matches;
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.category);
    });
  });

  playLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const card = link.closest(".game-card");
      const title = card?.dataset.gameTitle;
      if (!title) return;
      try {
        localStorage.setItem(RECENT_KEY, title);
      } catch {
        // localStorage 비활성 환경 무시
      }
    });
  });

  loadRecentGame();
  loadBlackjackBankroll();
})();
