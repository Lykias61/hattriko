    "use strict";

    const SUPABASE_URL = "https://mklvyckqobnpimzvpjpe.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_49U0GRjfl-_YzuTTvm7PNw__5NkibIa";
    const supabase = window.__HATTRIKO_SUPABASE_CLIENT__ || window.supabase?.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY,
      {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}}
    );
    let currentUserProfile = null;
    let recoveredEloUserId = null;
    const COOKIE_CONSENT_KEY = "hattriko_cookie_consent_v1";

    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    const modeFromQuery = {
      "super-lig": "super",
      "super-lig-gurme": "gourmet",
      "turkey": "gourmet"
    };
    const modeLabels = {
      all: "Karma Ligler",
      super: "Süper Lig",
      gourmet: "Süper Lig Gurme"
    };
    const playerLabels = {X: "A", O: "B"};
    const legacyGourmetLink = requestedMode === "super-lig"
      && new URLSearchParams(window.location.search).get("clubs") === "43";
    const initialMode = legacyGourmetLink
      ? "gourmet"
      : Object.hasOwn(modeFromQuery, requestedMode) ? modeFromQuery[requestedMode] : "all";
    const state = {
      players: [], pairPlayers: new Map(), neighbors: new Map(), rows: [], cols: [],
      cells: Array(9).fill(null), current: "X", selected: null, gameOver: false,
      score: {X: 0, O: 0}, round: 0,
      mode: initialMode,
      teamCatalog: [],
      teamLogos: new Map(), suggestions: [], suggestionIndex: -1, chosenPlayerId: null,
      lastMove: null,
      auth: {session: null, user: null, pendingIntent: null},
      session: {
        playMode: "local", pendingMode: "local", duration: 0, pendingDuration: 30,
        botDifficulty: "medium", localMark: "X", roomCode: null, roomHost: false,
        inviteUrl: "", linkVisible: false, matchId: null, opponent: null,
        turnDeadline: 0, turnToken: 0, lastWinnerMark: null, eloSettled: false,
        resultReason: ""
      },
      network: {
        socket: null, status: "offline", connecting: null,
        reconnectTimer: null, reconnectAttempts: 0,
        realtime: {
          channel: null, roomId: null, topic: null, status: "idle",
          clientId: globalThis.crypto?.randomUUID?.() || `client-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          peerSeen: false, leaving: false, eventCounter: 0, seenEvents: new Set(), leaveTimer: null
        }
      }
    };
    let pendingOutgoingModeChange = null;
    let pendingIncomingModeChange = null;

    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const el = id => document.getElementById(id);
    const ui = {
      board: el("board"), round: el("roundText"),
      turnCard: el("turnCard"), turnMark: el("turnMark"), turnTitle: el("turnTitle"), turnHint: el("turnHint"),
      scoreX: el("scoreX"), scoreO: el("scoreO"), scoreMarkX: el("scoreMarkX"), scoreMarkO: el("scoreMarkO"), newBtn: el("newBtn"),
      modeButtons: [...document.querySelectorAll("[data-mode]")],
      playModeButtons: [...document.querySelectorAll("[data-play-mode]")],
      sessionSummary: el("sessionSummary"), playStateText: el("playStateText"), turnTimer: el("turnTimer"),
      dialog: el("dialog"), form: el("answerForm"), matchup: el("matchup"), modalKicker: el("modalKicker"),
      input: el("answerInput"), suggestions: el("answerSuggestions"), error: el("errorText"),
      closeBtn: el("closeBtn"), cancelBtn: el("cancelBtn"), toast: el("toastArea"),
      resultDialog: el("resultDialog"), resultSymbol: el("resultSymbol"), resultTitle: el("resultTitle"),
      resultCopy: el("resultCopy"), goalWord: el("goalWord"), replayBtn: el("replayBtn"), resultMenuBtn: el("resultMenuBtn"),
      modeChangeDialog: el("modeChangeDialog"), modeChangeCopy: el("modeChangeCopy"), acceptModeChangeBtn: el("acceptModeChangeBtn"), rejectModeChangeBtn: el("rejectModeChangeBtn"),
      identityChip: el("identityChip"), accountBtn: el("accountBtn"), accountAvatar: el("accountAvatar"), accountName: el("accountName"), accountHint: el("accountHint"), headerLogoutBtn: el("headerLogoutBtn"), leaderboardBtn: el("leaderboardBtn"),
      authDialog: el("authDialog"), authTitle: el("authTitle"), authLead: el("authLead"), authCloseBtn: el("authCloseBtn"),
      authTabs: el("authTabs"), authTabButtons: [...document.querySelectorAll("[data-auth-tab]")],
      loginForm: el("loginForm"), loginIdentifier: el("loginIdentifier"), loginPassword: el("loginPassword"), loginStatus: el("loginStatus"),
      registerForm: el("registerForm"), registerUsername: el("registerUsername"), registerEmail: el("registerEmail"),
      registerPassword: el("registerPassword"), registerPasswordConfirm: el("registerPasswordConfirm"), registerStatus: el("registerStatus"), legalConsent: el("legalConsent"),
      verifyForm: el("verifyForm"), verifyEmail: el("verifyEmail"), verifyStatus: el("verifyStatus"), resendCodeBtn: el("resendCodeBtn"), backToLoginBtn: el("backToLoginBtn"),
      profilePane: el("profilePane"), profileAvatar: el("profileAvatar"), profileName: el("profileName"), profileEmail: el("profileEmail"), profileElo: el("profileElo"),
      profilePlayed: el("profilePlayed"), profileWins: el("profileWins"), profileLosses: el("profileLosses"), profileWinRate: el("profileWinRate"), profileMatchHistory: el("profileMatchHistory"),
      logoutBtn: el("logoutBtn"),
      deleteAccountBtn: el("deleteAccountBtn"), deleteAccountStatus: el("deleteAccountStatus"),
      durationDialog: el("durationDialog"), durationCloseBtn: el("durationCloseBtn"), durationLead: el("durationLead"),
      durationButtons: [...document.querySelectorAll("[data-duration]")], difficultyWrap: el("difficultyWrap"),
      difficultyButtons: [...document.querySelectorAll("[data-difficulty]")], startModeBtn: el("startModeBtn"),
      roomDialog: el("roomDialog"), roomCloseBtn: el("roomCloseBtn"), roomStatus: el("roomStatus"), roomLink: el("roomLink"),
      toggleRoomLinkBtn: el("toggleRoomLinkBtn"), copyRoomLinkBtn: el("copyRoomLinkBtn"),
      queueDialog: el("queueDialog"), queueText: el("queueText"), cancelQueueBtn: el("cancelQueueBtn"),
      leaderboardDialog: el("leaderboardDialog"), leaderboardCloseBtn: el("leaderboardCloseBtn"), leaderboardBody: el("leaderboardBody"), leaderboardStatus: el("leaderboardStatus"),
      cookieBanner: el("cookieBanner"), acceptCookieBtn: el("acceptCookieBtn")
    };

    function clean(value) {
      return String(value ?? "").replace(/\s+/g, " ").trim();
    }

    function normalized(value) {
      return clean(value).toLocaleLowerCase("tr-TR").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ø/g, "o")
        .replace(/ß/g, "ss").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    }

    function pairKey(a, b) {
      return [a, b].sort((x, y) => x.localeCompare(y, "tr")).join("\u241f");
    }

    function shuffled(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function validatePlayers(raw) {
      if (!Array.isArray(raw)) throw new Error("JSON kök değeri bir dizi olmalı.");
      const byId = new Map();
      raw.forEach((item, index) => {
        if (!item || typeof item !== "object") return;
        const id = clean(item.id) || `local-${index}`;
        const name = clean(item.name);
        const teams = [...new Set((Array.isArray(item.teams) ? item.teams : []).map(clean).filter(Boolean))];
        if (!name || !teams.length) return;
        const existing = byId.get(id);
        if (existing) existing.teams = [...new Set([...existing.teams, ...teams])];
        else byId.set(id, {id, name, teams, nat: clean(item.nat)});
      });
      const result = [...byId.values()];
      if (result.length < 2) throw new Error("Kullanılabilir oyuncu kaydı bulunamadı.");
      return result;
    }

    function validateTeams(raw) {
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw.flatMap(item => {
        const name = clean(typeof item === "string" ? item : item?.name);
        if (!name || seen.has(name)) return [];
        seen.add(name);
        const logo = clean(item?.logo).replace(/\\/g, "/");
        const league = clean(item?.league);
        return [{
          id: clean(item?.id), name, league,
          leagueName: clean(item?.league_name),
          current: item?.current !== false,
          gourmet: typeof item?.gourmet === "boolean" ? item.gourmet : league === "TR1",
          logo: /^assets\/logos\/[a-zA-Z0-9._-]+\.(?:png|jpe?g)$/i.test(logo) ? logo : ""
        }];
      });
    }

    function indexData(players, teamCatalog = []) {
      state.players = players
        .map(player => ({...player, searchName: normalized(player.name)}))
        .sort((a, b) => a.name.localeCompare(b.name, "tr"));
      state.teamCatalog = teamCatalog;
      state.teamLogos = new Map(teamCatalog.filter(team => team.logo).map(team => [team.name, team.logo]));
      state.pairPlayers = new Map();
      state.neighbors = new Map();
      state.players.forEach(player => {
        const teams = [...new Set(player.teams.map(clean).filter(Boolean))];
        for (let i = 0; i < teams.length; i++) {
          for (let j = i + 1; j < teams.length; j++) {
            const [a, b] = [teams[i], teams[j]];
            const key = pairKey(a, b);
            if (!state.pairPlayers.has(key)) state.pairPlayers.set(key, []);
            if (!state.pairPlayers.get(key).some(item => item.id === player.id)) state.pairPlayers.get(key).push(player);
            if (!state.neighbors.has(a)) state.neighbors.set(a, new Set());
            if (!state.neighbors.has(b)) state.neighbors.set(b, new Set());
            state.neighbors.get(a).add(b);
            state.neighbors.get(b).add(a);
          }
        }
      });
    }

    function intersection(first, second) {
      const result = [];
      const [small, large] = first.size < second.size ? [first, second] : [second, first];
      small.forEach(value => { if (large.has(value)) result.push(value); });
      return result;
    }

    function findBoard() {
      const allowedTeams = new Set(
        state.teamCatalog
          .filter(team => {
            if (state.mode === "gourmet") return team.gourmet;
            if (state.mode === "super") return team.league === "TR1" && team.current;
            return team.current;
          })
          .map(team => team.name)
      );
      const isAllowed = team => allowedTeams.has(team);
      const scopedNeighbors = new Map();
      const neighborsFor = team => {
        if (!scopedNeighbors.has(team)) {
          const neighbors = state.neighbors.get(team) || new Set();
          scopedNeighbors.set(
            team,
            new Set([...neighbors].filter(isAllowed))
          );
        }
        return scopedNeighbors.get(team);
      };
      const eligible = [...state.neighbors]
        .filter(([team]) => isAllowed(team) && neighborsFor(team).size >= 3)
        .map(([team]) => team);
      const candidates = shuffled(eligible);

      for (let i = 0; i < candidates.length - 2; i++) {
        const a = candidates[i];
        for (let j = i + 1; j < candidates.length - 1; j++) {
          const b = candidates[j];
          const commonAB = intersection(neighborsFor(a), neighborsFor(b));
          if (commonAB.length < 3) continue;
          const commonSet = new Set(commonAB);
          for (let k = j + 1; k < candidates.length; k++) {
            const c = candidates[k];
            const common = intersection(commonSet, neighborsFor(c));
            if (common.length < 3) continue;
            const rows = shuffled([a, b, c]);
            const cols = shuffled(common).slice(0, 3);
            const valid = rows.every(row => cols.every(col =>
              (state.pairPlayers.get(pairKey(row, col))?.length ?? 0) > 0
            ));
            if (valid) return Math.random() > .5 ? {rows: cols, cols: rows} : {rows, cols};
          }
        }
      }
      throw new Error("Bu veri içinde eksiksiz bir 3×3 takım kesişimi bulunamadı.");
    }

    function hueFor(team) {
      let hash = 0;
      for (const char of team) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
      return Math.abs(hash) % 360;
    }

    function shortCode(team) {
      const words = team.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
      return (words.length > 1 ? words.map(word => word[0]).join("") : words[0]?.slice(0,3) || "FC").slice(0,3).toLocaleUpperCase("tr-TR");
    }

    function badge(team) {
      const logo = state.teamLogos.get(team);
      if (logo) {
        const logoClass = team === "Amed SK" ? " logo-amed" : team === "Çorum FK" ? " logo-corum" : "";
        return `<span class="badge has-logo${logoClass}"><img class="badge-logo" src="${escapeHtml(logo)}" alt="" width="31" height="31"></span>`;
      }
      return `<span class="badge" style="--hue:${hueFor(team)}">${shortCode(team)}</span>`;
    }

    function teamBox(team, isRow = false) {
      return `<div class="team ${isRow ? "row" : ""}" role="${isRow ? "rowheader" : "columnheader"}">
        ${badge(team)}<span class="team-name" title="${escapeHtml(team)}">${escapeHtml(team)}</span>
      </div>`;
    }

    function escapeHtml(value) {
      return clean(value).replace(/[&<>"]/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[char]);
    }

    function moveVisual(mark) {
      if (mark === "X") {
        return `<span class="move-symbol symbol-cleats" aria-hidden="true"><img src="assets/x-cleats-cutout.png" alt=""></span>`;
      }
      return `<span class="move-symbol symbol-o-image" aria-hidden="true"><img src="assets/o-penalty-mark.png" alt=""></span>`;
    }

    function goalBallVisual() {
      return `<span class="goal-ball-runner"><span class="ball-trail"></span><img class="goal-ball" src="assets/football-ball.png" alt="" width="76" height="76"></span>`;
    }

    const playModeLabels = {local: "Aynı Ekranda", bot: "Bota Karşı", private: "Özel Oda", ranked: "Rekabetçi"};
    const durationLabels = {0: "Sınırsız", 15: "15 sn", 30: "30 sn", 60: "1 dk"};

    function botSymbol() {
      return state.session.localMark === "X" ? "O" : "X";
    }

    function playerName(mark) {
      if (state.session.playMode === "bot") return mark === botSymbol() ? "Bot" : (state.auth.user?.username || "Sen");
      if (["private", "ranked"].includes(state.session.playMode)) {
        return mark === state.session.localMark ? (state.auth.user?.username || "Sen") : (state.session.opponent?.username || "Rakip");
      }
      return playerLabels[mark];
    }

    function isHumanTurn() {
      if (state.session.playMode === "bot") return state.current !== botSymbol();
      if (["private", "ranked"].includes(state.session.playMode)) return state.current === state.session.localMark;
      return true;
    }

    function renderBoard() {
      const modeName = modeLabels[state.mode];
      ui.board.dataset.mode = state.mode;
      ui.board.setAttribute("aria-label", `${modeName} Futbol XOX oyun tahtası`);
      ui.board.dataset.intersectionCounts = state.rows
        .flatMap(row => state.cols.map(col => (state.pairPlayers.get(pairKey(row, col)) || []).length))
        .join(",");
      ui.board.innerHTML = `<div class="corner" aria-hidden="true">⌗</div>${state.cols.map(team => teamBox(team)).join("")}`;
      state.rows.forEach((row, rowIndex) => {
        ui.board.insertAdjacentHTML("beforeend", teamBox(row, true));
        state.cols.forEach((col, colIndex) => {
          const index = rowIndex * 3 + colIndex;
          const move = state.cells[index];
          const square = document.createElement("button");
          square.type = "button";
          square.className = `square${move ? ` ${move.mark.toLowerCase()}${state.lastMove === index ? " just-played" : ""}` : ""}`;
          square.dataset.index = index;
          square.setAttribute("role", "gridcell");
          square.setAttribute("aria-label", move ? `${row}, ${col}: ${playerLabels[move.mark]} Oyuncusu, ${move.player}` : `${row} ve ${col} kesişimi`);
          square.disabled = Boolean(move) || state.gameOver || !isHumanTurn();
          square.innerHTML = move
            ? `${moveVisual(move.mark)}<span class="answer" title="${escapeHtml(move.player)}">${escapeHtml(move.player)}</span>`
            : `<span class="plus" aria-hidden="true">＋</span>`;
          square.addEventListener("click", () => openDialog(index));
          ui.board.appendChild(square);
        });
      });
    }

    function renderTurn() {
      const color = state.current === "X" ? "#ef4444" : "#f8fafc";
      ui.turnCard.style.setProperty("--turn-color", color);
      ui.turnMark.innerHTML = moveVisual(state.current);
      if (!ui.scoreMarkX.hasChildNodes()) ui.scoreMarkX.innerHTML = moveVisual("X");
      if (!ui.scoreMarkO.hasChildNodes()) ui.scoreMarkO.innerHTML = moveVisual("O");
      if (!state.gameOver) {
        ui.turnTitle.textContent = `${playerName(state.current)} Oyuncusu`;
        ui.turnHint.textContent = isHumanTurn() ? "Bir kesişim karesi seç" : "Rakibin hamlesi bekleniyor";
      }
      ui.scoreX.textContent = state.score.X;
      ui.scoreO.textContent = state.score.O;
    }

    function newGame(showMessage = true) {
      closeResultDialog();
      stopTurnTimer();
      clearTimeout(botTimer);
      state.session.turnToken += 1;
      try {
        const board = findBoard();
        state.rows = board.rows;
        state.cols = board.cols;
        state.cells = Array(9).fill(null);
        state.current = state.round % 2 === 0 ? "X" : "O";
        state.selected = null;
        state.gameOver = false;
        state.lastMove = null;
        state.session.lastWinnerMark = null;
        state.session.resultReason = "";
        clearTimeout(moveAnimationTimer);
        state.round += 1;
        const modeName = modeLabels[state.mode];
        ui.round.textContent = `Maç ${String(state.round).padStart(2,"0")} · ${modeName}`;
        renderBoard();
        renderTurn();
        renderSessionState();
        startTurnTimer();
        scheduleBotTurn();
        broadcastBoardSync();
        if (showMessage) toast("Yeni geçerli tahta hazır.", "note");
      } catch (error) {
        ui.board.innerHTML = `<div class="loading">${escapeHtml(error.message)}</div>`;
        toast(error.message, "bad", 4500);
      }
    }

    function renderMode() {
      const rankedModeLocked = state.session.playMode === "ranked";
      ui.modeButtons.forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
        button.disabled = rankedModeLocked;
        button.title = rankedModeLocked ? "Rekabetçi eşleşmede oyun modu sabittir." : "";
      });
    }

    function syncModeUrl() {
      const url = new URL(window.location.href);
      url.searchParams.delete("clubs");
      if (state.mode === "super") url.searchParams.set("mode", "super-lig");
      else if (state.mode === "gourmet") url.searchParams.set("mode", "super-lig-gurme");
      else url.searchParams.delete("mode");
      window.history.replaceState(null, "", url);
    }

    function applyMode(mode, showMessage = true) {
      if (!Object.hasOwn(modeLabels, mode) || mode === state.mode) return;
      closeDialog();
      state.mode = mode;
      state.round = 0;
      state.score = {X: 0, O: 0};
      renderMode();
      syncModeUrl();
      if (!state.players.length) return;
      newGame(false);
      if (showMessage) toast(`${modeLabels[mode]} modu açıldı.`, "note");
    }

    function setMode(mode) {
      if (!Object.hasOwn(modeLabels, mode) || mode === state.mode) return;
      if (state.session.playMode === "ranked") {
        toast("Rekabetçi eşleşmede oyun modu sabittir.", "note");
        return;
      }
      if (state.session.playMode === "private" && state.session.opponent) {
        requestPrivateModeChange(mode);
        return;
      }
      applyMode(mode);
    }

    function openDialog(index) {
      if (state.gameOver || state.cells[index]) return;
      if (!isHumanTurn()) {
        toast("Şu anda rakibin sırası.", "note");
        return;
      }
      state.selected = index;
      const row = state.rows[Math.floor(index / 3)];
      const col = state.cols[index % 3];
      ui.modalKicker.textContent = `${playerLabels[state.current]} Oyuncusu hamlesi`;
      ui.matchup.innerHTML = `<div class="match-team">${badge(row)}<span class="team-name">${escapeHtml(row)}</span></div><span class="versus">×</span><div class="match-team">${badge(col)}<span class="team-name">${escapeHtml(col)}</span></div>`;
      ui.input.value = "";
      ui.error.textContent = "";
      resetSuggestions();
      ui.dialog.showModal();
      requestAnimationFrame(() => ui.input.focus());
    }

    function closeDialog() {
      state.selected = null;
      resetSuggestions();
      if (ui.dialog.open) ui.dialog.close();
    }

    function findAnswer(value, answers) {
      const needle = normalized(value);
      if (!needle) return null;
      const exact = answers.find(player => player.searchName === needle);
      if (exact) return exact;
      const surnameMatches = answers.filter(player => player.searchName.split(" ").at(-1) === needle);
      return surnameMatches.length === 1 ? surnameMatches[0] : null;
    }

    function resetSuggestions() {
      state.suggestions = [];
      state.suggestionIndex = -1;
      state.chosenPlayerId = null;
      ui.suggestions.replaceChildren();
      ui.suggestions.hidden = true;
      ui.input.setAttribute("aria-expanded", "false");
      ui.input.removeAttribute("aria-activedescendant");
    }

    function hideSuggestions() {
      state.suggestionIndex = -1;
      ui.suggestions.hidden = true;
      ui.input.setAttribute("aria-expanded", "false");
      ui.input.removeAttribute("aria-activedescendant");
    }

    function suggestionRank(searchName, needle) {
      if (searchName === needle) return 0;
      if (searchName.startsWith(needle)) return 1;
      if (searchName.split(" ").some(word => word.startsWith(needle))) return 2;
      return searchName.includes(needle) ? 3 : -1;
    }

    function renderSuggestions(value) {
      const needle = normalized(value);
      if (!needle) return resetSuggestions();
      const buckets = [[], [], [], []];
      state.players.forEach(player => {
        const rank = suggestionRank(player.searchName, needle);
        if (rank >= 0) buckets[rank].push(player);
      });
      state.suggestions = buckets.flat().slice(0, 5);
      state.suggestionIndex = -1;
      ui.suggestions.replaceChildren();

      state.suggestions.forEach((player, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "suggestion";
        option.id = `answer-option-${index}`;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");

        const name = document.createElement("span");
        name.className = "suggestion-name";
        name.textContent = player.name;
        option.append(name);
        option.addEventListener("mousedown", event => event.preventDefault());
        option.addEventListener("click", () => chooseSuggestion(index));
        ui.suggestions.appendChild(option);
      });

      const hasResults = state.suggestions.length > 0;
      ui.suggestions.hidden = !hasResults;
      ui.input.setAttribute("aria-expanded", String(hasResults));
    }

    function setSuggestionIndex(index) {
      if (!state.suggestions.length) return;
      const length = state.suggestions.length;
      state.suggestionIndex = (index + length) % length;
      [...ui.suggestions.children].forEach((option, optionIndex) => {
        const active = optionIndex === state.suggestionIndex;
        option.classList.toggle("active", active);
        option.setAttribute("aria-selected", String(active));
      });
      const active = ui.suggestions.children[state.suggestionIndex];
      ui.input.setAttribute("aria-activedescendant", active.id);
    }

    function chooseSuggestion(index) {
      const player = state.suggestions[index];
      if (!player) return;
      ui.input.value = player.name;
      state.chosenPlayerId = player.id;
      hideSuggestions();
      ui.error.textContent = "";
      ui.input.focus();
    }

    function commitCorrectMove(index, answer, playedBy, remote = false, nextDeadline = null) {
      const answerName = typeof answer === "string" ? answer : answer.name;
      state.cells[index] = {mark: playedBy, player: answerName};
      state.lastMove = index;
      renderBoard();
      clearTimeout(moveAnimationTimer);
      moveAnimationTimer = setTimeout(() => {
        if (state.lastMove !== index) return;
        state.lastMove = null;
        ui.board.querySelector(`[data-index="${index}"]`)?.classList.remove("just-played");
      }, 950);
      toast(`${answerName} doğru cevap!`, "good");
      const sharedDeadline = nextDeadline || (state.session.playMode === "private" ? Date.now() + 15_000 : null);
      if (!remote) broadcastGameEvent({kind: "answer", index, mark: playedBy, player: answerName, deadline: sharedDeadline});
      if (!finishIfNeeded()) switchTurn(sharedDeadline);
    }

    function commitFailedMove(index, playedBy, value, remote = false, nextDeadline = null) {
      const sharedDeadline = nextDeadline || (state.session.playMode === "private" ? Date.now() + 15_000 : null);
      if (!remote) broadcastGameEvent({kind: "pass", index, mark: playedBy, player: "", deadline: sharedDeadline});
      switchTurn(sharedDeadline);
      showWrongFeedback(index);
      ui.turnHint.textContent = `${playerName(playedBy)} yanlış cevap verdi`;
      toast(value ? `${value} bu kesişimde bulunamadı. Sıra geçti.` : `${playerName(playedBy)} pas geçti.`, "bad");
    }

    function submitAnswer(event) {
      event.preventDefault();
      const value = clean(ui.input.value);
      if (!value) {
        ui.error.textContent = "Bir futbolcu adı yazmalısın.";
        ui.input.focus();
        return;
      }
      const index = state.selected;
      if (index === null || state.cells[index] || state.gameOver) return closeDialog();
      const row = state.rows[Math.floor(index / 3)];
      const col = state.cols[index % 3];
      const answers = state.pairPlayers.get(pairKey(row, col)) || [];
      const answer = state.chosenPlayerId
        ? answers.find(player => player.id === state.chosenPlayerId) || null
        : findAnswer(value, answers);
      const playedBy = state.current;
      closeDialog();

      if (state.session.playMode === "ranked") {
        sendSocket({type: "ranked_answer", match_id: state.session.matchId, index, player_id: answer?.id || null});
        toast("Cevabın sunucuya gönderildi.", "note");
        return;
      }

      if (answer) {
        commitCorrectMove(index, answer, playedBy);
      } else {
        commitFailedMove(index, playedBy, value);
      }
    }

    function switchTurn(deadline = null) {
      state.current = state.current === "X" ? "O" : "X";
      renderTurn();
      renderBoard();
      startTurnTimer(deadline);
      scheduleBotTurn();
    }

    function showWrongFeedback(index) {
      const square = ui.board.querySelector(`[data-index="${index}"]`);
      if (!square) return;
      square.classList.remove("wrong-flash");
      square.querySelector(".invalid-burst")?.remove();
      void square.offsetWidth;
      square.classList.add("wrong-flash");
      const burst = document.createElement("span");
      burst.className = "invalid-burst";
      burst.setAttribute("aria-hidden", "true");
      burst.innerHTML = "<b>GEÇERSİZ</b>";
      square.appendChild(burst);
      setTimeout(() => {
        square.classList.remove("wrong-flash");
        burst.remove();
      }, 760);
    }

    function showWinCelebration(line, mark) {
      const first = ui.board.querySelector(`[data-index="${line[0]}"]`);
      const last = ui.board.querySelector(`[data-index="${line.at(-1)}"]`);
      if (!first || !last) return;
      const boardRect = ui.board.getBoundingClientRect();
      const firstRect = first.getBoundingClientRect();
      const lastRect = last.getBoundingClientRect();
      const x1 = firstRect.left - boardRect.left + firstRect.width / 2;
      const y1 = firstRect.top - boardRect.top + firstRect.height / 2;
      const x2 = lastRect.left - boardRect.left + lastRect.width / 2;
      const y2 = lastRect.top - boardRect.top + lastRect.height / 2;

      const namespace = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(namespace, "svg");
      svg.classList.add("win-line", mark.toLowerCase());
      svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      const stroke = document.createElementNS(namespace, "line");
      stroke.setAttribute("x1", x1);
      stroke.setAttribute("y1", y1);
      stroke.setAttribute("x2", x2);
      stroke.setAttribute("y2", y2);
      stroke.setAttribute("pathLength", "1");
      svg.appendChild(stroke);
      ui.board.appendChild(svg);
      scheduleResultDialog(mark, 850);
    }

    function closeResultDialog() {
      clearTimeout(resultTimer);
      document.body.classList.remove("goal-active");
      ui.resultDialog.classList.remove("letters-active");
      if (ui.resultDialog.open) ui.resultDialog.close();
    }

    function showVictoryOverlay(winnerName) {
      const mark = state.session.lastWinnerMark || Object.keys(playerLabels).find(key => playerLabels[key] === winnerName) || null;
      const hasWinner = Boolean(winnerName);
      const letters = ["G", "O", "O", "O", "O", "O", "O", "L", "!"];

      ui.resultDialog.classList.toggle("is-draw", !hasWinner);
      ui.resultDialog.classList.remove("letters-active");
      document.body.classList.toggle("goal-active", hasWinner);
      ui.resultDialog.style.setProperty("--result-color", mark === "X" ? "#ef4444" : "#f8fafc");
      ui.resultSymbol.innerHTML = hasWinner ? goalBallVisual() : '<span class="result-draw">=</span>';
      ui.goalWord.replaceChildren(...letters.map((letter, index) => {
        const span = document.createElement("span");
        span.textContent = letter;
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--letter-delay", `${((index + 1) * .05).toFixed(2)}s`);
        return span;
      }));
      ui.resultTitle.textContent = hasWinner ? `${winnerName} Oyuncusu Kazandı` : "Oyun Bitti! Berabere";
      ui.resultCopy.textContent = state.session.resultReason || (hasWinner ? "Üçlü seri tamamlandı." : "Tahtada boş kare kalmadı.");

      if (!ui.resultDialog.open) ui.resultDialog.showModal();
      if (!hasWinner) return;

      const runner = ui.resultSymbol.querySelector(".goal-ball-runner");
      const revealLetters = () => ui.resultDialog.classList.add("letters-active");
      const onTravelEnd = event => {
        if (event.target !== runner || event.animationName !== "ballTravel") return;
        runner.removeEventListener("animationend", onTravelEnd);
        revealLetters();
      };
      runner.addEventListener("animationend", onTravelEnd);
    }

    function scheduleResultDialog(mark, delay = 0) {
      clearTimeout(resultTimer);
      resultTimer = setTimeout(() => showVictoryOverlay(mark ? playerName(mark) : null), delay);
    }

    function finishIfNeeded() {
      const line = wins.find(indices => {
        const marks = indices.map(index => state.cells[index]?.mark);
        return marks[0] && marks.every(mark => mark === marks[0]);
      });
      if (line) {
        state.gameOver = true;
        stopTurnTimer();
        state.session.resultReason = "";
        state.session.lastWinnerMark = state.current;
        state.score[state.current] += 1;
        renderBoard();
        line.forEach(index => ui.board.querySelector(`[data-index="${index}"]`)?.classList.add("win"));
        showWinCelebration(line, state.current);
        ui.turnTitle.textContent = `${playerName(state.current)} Oyuncusu kazandı!`;
        ui.turnHint.textContent = "Üçlü tamamlandı";
        renderTurn();
        toast(`${playerName(state.current)} Oyuncusu maçı kazandı!`, "good", 3600);
        return true;
      }
      if (state.cells.every(Boolean)) {
        state.gameOver = true;
        stopTurnTimer();
        state.session.resultReason = "";
        state.session.lastWinnerMark = null;
        renderBoard();
        ui.turnMark.textContent = "=";
        ui.turnTitle.textContent = "Berabere";
        ui.turnHint.textContent = "Tahtada boş kare kalmadı";
        scheduleResultDialog(null, 240);
        toast("Maç berabere bitti.", "note");
        return true;
      }
      return false;
    }

    function setDataset(raw, teamRaw = []) {
      const players = validatePlayers(raw);
      const teams = validateTeams(teamRaw);
      indexData(players, teams);
      state.round = 0;
      state.score = {X: 0, O: 0};
      renderMode();
      syncModeUrl();
      newGame(false);
    }

    function showDatasetError(error) {
      const message = `Oyuncu verisi yüklenemedi: ${error.message}`;
      ui.board.innerHTML = `<div class="loading">${escapeHtml(message)}<br>Oyunu yerel HTTP sunucusu üzerinden aç.</div>`;
      toast(message, "bad", 5200);
    }

    async function loadDefaultData() {
      try {
        const [playerResponse, teamResponse] = await Promise.all([
          fetch("./players.json"),
          fetch("./teams.json")
        ]);
        if (!playerResponse.ok) throw new Error(`players.json HTTP ${playerResponse.status}`);
        if (!teamResponse.ok) throw new Error(`teams.json HTTP ${teamResponse.status}`);
        const [players, teams] = await Promise.all([playerResponse.json(), teamResponse.json()]);
        setDataset(players, teams);
      } catch (error) {
        showDatasetError(error);
      }
    }

    function setFormStatus(element, message = "", good = false) {
      element.textContent = message;
      element.classList.toggle("good", good);
    }

    function initializeCookieConsent() {
      let accepted = false;
      try {
        accepted = localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted";
      } catch (_) {}
      ui.cookieBanner.hidden = accepted;
      document.body.classList.toggle("cookie-notice-visible", !accepted);
    }

    function acceptCookieConsent() {
      try {
        localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
      } catch (_) {}
      ui.cookieBanner.hidden = true;
      document.body.classList.remove("cookie-notice-visible");
    }

    function authInitials(name = "Misafir") {
      return clean(name).slice(0, 2).toLocaleUpperCase("tr-TR") || "M";
    }

    function renderAccount() {
      const user = state.auth.user;
      ui.accountAvatar.textContent = user ? authInitials(user.username) : "M";
      ui.accountName.textContent = user?.username || "Misafir";
      ui.accountHint.textContent = user ? `🏆 ${user.elo_rating} ELO` : "";
      ui.identityChip.setAttribute("aria-label", user ? `${user.username}, ${user.elo_rating} ELO` : "Misafir oyuncu");
      ui.identityChip.classList.toggle("signed-in", Boolean(user));
      ui.accountBtn.hidden = Boolean(user);
      ui.headerLogoutBtn.hidden = !user;
      if (user) {
        ui.profileAvatar.textContent = authInitials(user.username);
        ui.profileName.textContent = user.username;
        ui.profileEmail.textContent = user.email;
        ui.profileElo.textContent = user.elo_rating;
      }
    }

    function updateUIForLoggedInUser() {
      state.auth.user = currentUserProfile;
      renderAccount();
    }

    function showAuthPane(name) {
      const profile = name === "profile";
      ui.authTabs.hidden = profile || name === "verify";
      ui.loginForm.hidden = name !== "login";
      ui.registerForm.hidden = name !== "register";
      ui.verifyForm.hidden = name !== "verify";
      ui.profilePane.hidden = !profile;
      ui.authTabButtons.forEach(button => button.classList.toggle("active", button.dataset.authTab === name));
      const titles = {login: "Giriş Yap", register: "Kayıt Ol", verify: "E-postanı Doğrula", profile: "Kullanıcı Profili"};
      ui.authTitle.textContent = titles[name] || titles.login;
      if (name === "login") requestAnimationFrame(() => ui.loginIdentifier.focus());
      if (name === "register") requestAnimationFrame(() => ui.registerUsername.focus());
      if (name === "verify") requestAnimationFrame(() => ui.verifyEmail.focus());
    }

    function openAuth(tab = "login") {
      closeDialog();
      showAuthPane(state.auth.user ? "profile" : tab);
      if (!ui.authDialog.open) ui.authDialog.showModal();
      if (state.auth.user) loadProfileCompetition().catch(error => toast(error.message, "bad", 4200));
    }

    function closeAuth() {
      if (ui.authDialog.open) ui.authDialog.close();
    }

    function requireSupabase() {
      if (!supabase) throw new Error("Supabase istemcisi yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.");
      return supabase;
    }

    async function openLeaderboard() {
      closeDialog();
      ui.leaderboardBody.innerHTML = '<tr><td class="leaderboard-empty" colspan="4">Sıralama yükleniyor…</td></tr>';
      setFormStatus(ui.leaderboardStatus);
      if (!ui.leaderboardDialog.open) ui.leaderboardDialog.showModal();
      try {
        const {data, error} = await requireSupabase().rpc("get_ranked_leaderboard", {p_limit: 50});
        if (error) throw new Error(authErrorMessage(error, "ELO sıralaması yüklenemedi."));
        const rows = Array.isArray(data) ? data : [];
        ui.leaderboardBody.innerHTML = rows.length ? rows.map(row => {
          const current = currentUserProfile && clean(row.username) === clean(currentUserProfile.username);
          return `<tr${current ? ' class="is-current"' : ""}>
            <td class="leaderboard-rank">${Number(row.rank_position || 0)}</td>
            <td>${escapeHtml(row.username)}</td>
            <td class="leaderboard-elo">${Number(row.elo_rating || 0)}</td>
            <td>${Number(row.wins || 0)} / ${Number(row.losses || 0)}</td>
          </tr>`;
        }).join("") : '<tr><td class="leaderboard-empty" colspan="4">Henüz sıralanacak oyuncu yok.</td></tr>';
      } catch (error) {
        ui.leaderboardBody.innerHTML = '<tr><td class="leaderboard-empty" colspan="4">Sıralama şu anda kullanılamıyor.</td></tr>';
        setFormStatus(ui.leaderboardStatus, error.message);
      }
    }

    async function loadProfileCompetition() {
      if (!currentUserProfile) return;
      const client = requireSupabase();
      const [statsResponse, historyResponse] = await Promise.all([
        client.rpc("get_my_ranked_stats"),
        client.rpc("get_my_ranked_history", {p_limit: 10})
      ]);
      if (statsResponse.error) throw new Error(authErrorMessage(statsResponse.error, "Ranked istatistikleri yüklenemedi."));
      if (historyResponse.error) throw new Error(authErrorMessage(historyResponse.error, "Maç geçmişi yüklenemedi."));
      const stats = Array.isArray(statsResponse.data) ? statsResponse.data[0] : statsResponse.data;
      ui.profilePlayed.textContent = Number(stats?.matches_played || 0);
      ui.profileWins.textContent = Number(stats?.wins || 0);
      ui.profileLosses.textContent = Number(stats?.losses || 0);
      ui.profileWinRate.textContent = `%${Number(stats?.win_rate || 0).toLocaleString("tr-TR")}`;
      const history = Array.isArray(historyResponse.data) ? historyResponse.data : [];
      ui.profileMatchHistory.innerHTML = history.length ? history.map(match => {
        const delta = Number(match.rating_delta || 0);
        const date = new Date(match.played_at).toLocaleString("tr-TR", {dateStyle: "short", timeStyle: "short"});
        return `<div class="history-row" title="${escapeHtml(date)}">
          <span class="history-result ${match.is_winner ? "win" : "loss"}">${match.is_winner ? "GALİP" : "MAĞLUP"}</span>
          <span class="history-opponent">${escapeHtml(match.opponent_username || "Rakip")}</span>
          <span class="history-delta ${delta >= 0 ? "positive" : "negative"}">${delta > 0 ? "+" : ""}${delta}</span>
        </div>`;
      }).join("") : "<p>Henüz ranked maç yok.</p>";
    }

    function authErrorMessage(error, fallback = "İşlem tamamlanamadı.") {
      const message = clean(error?.message || error?.error_description || "");
      const lowered = message.toLocaleLowerCase("tr-TR");
      if (error?.code === "PGRST205" || lowered.includes("profiles") && lowered.includes("schema cache")) {
        return "Supabase profiles tablosu henüz kurulmamış. supabase_schema.sql dosyasını Supabase SQL Editor'da bir kez çalıştır.";
      }
      if (error?.code === "PGRST202" && lowered.includes("delete_own_account")) {
        return "Hesap silme fonksiyonu henüz kurulmamış. Güncel supabase_schema.sql dosyasını Supabase SQL Editor'da çalıştır.";
      }
      if (lowered.includes("invalid login credentials")) return "Kullanıcı adı/e-posta veya şifre hatalı.";
      if (lowered.includes("email not confirmed")) return "Önce e-postana gönderilen doğrulama bağlantısını açmalısın.";
      if (lowered.includes("user already registered")) return "Bu e-posta adresiyle zaten bir hesap var.";
      if (lowered.includes("rate limit")) return "Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar dene.";
      return message || fallback;
    }

    function authRedirectUrl() {
      return new URL(location.pathname, location.origin).href;
    }

    async function registerUser(username, email, password, passwordConfirm, legalAccepted = false) {
      const client = requireSupabase();
      const cleanUsername = clean(username);
      const cleanEmail = clean(email).toLocaleLowerCase("tr-TR");
      if (!legalAccepted) throw new Error("Lütfen sözleşme ve KVKK metnini onaylayın.");
      if (password !== passwordConfirm) throw new Error("Şifreler eşleşmiyor.");
      if (password.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(cleanUsername)) {
        throw new Error("Kullanıcı adı 3-24 karakter olmalı; harf, sayı, nokta, tire ve alt çizgi kullanılabilir.");
      }

      const {data: usernameAvailable, error: lookupError} = await client
        .rpc("is_username_available", {p_username: cleanUsername});
      if (lookupError) throw new Error(authErrorMessage(lookupError));
      if (!usernameAvailable) throw new Error("Bu kullanıcı adı zaten kullanılıyor.");

      const {data, error} = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
            age_over_13: true,
            terms_accepted_at: new Date().toISOString(),
            terms_version: "2026-08-25-v2",
            privacy_version: "2026-08-25-v2"
          },
          emailRedirectTo: authRedirectUrl()
        }
      });
      if (error) throw new Error(authErrorMessage(error, "Kayıt sırasında bir hata oluştu."));
      return data;
    }

    async function loginUser(identifier, password) {
      const client = requireSupabase();
      let targetEmail = clean(identifier).toLocaleLowerCase("tr-TR");
      if (!targetEmail.includes("@")) {
        const {data: profileEmail, error: profileError} = await client
          .rpc("resolve_login_email", {p_username: targetEmail});
        if (profileError) throw new Error(authErrorMessage(profileError, "Kullanıcı adı aranamadı."));
        if (!profileEmail) throw new Error("Bu kullanıcı adına ait bir hesap bulunamadı.");
        targetEmail = profileEmail;
      }

      const {data, error} = await client.auth.signInWithPassword({email: targetEmail, password});
      if (error) throw new Error(authErrorMessage(error, "Giriş başarısız."));
      state.auth.session = data.session;
      await fetchUserProfile(data.user.id);
      return data;
    }

    async function fetchUserProfile(userId) {
      const client = requireSupabase();
      const {data, error} = await client
        .from("profiles")
        .select("id, username, email, elo_rating, created_at")
        .eq("id", userId)
        .single();
      if (error) throw new Error(authErrorMessage(error, "Profil bilgisi yüklenemedi."));
      currentUserProfile = {...data, elo_rating: Number(data.elo_rating ?? 1000)};
      updateUIForLoggedInUser();
      if (recoveredEloUserId !== userId) {
        recoveredEloUserId = userId;
        recoverPendingEloClaims().catch(error => {
          recoveredEloUserId = null;
          console.warn("Bekleyen ELO sonuçları alınamadı:", error.message);
        });
      }
      return currentUserProfile;
    }

    async function recoverPendingEloClaims() {
      if (!currentUserProfile) return {matchesApplied: 0, pointChange: 0};
      const client = requireSupabase();
      const {data, error} = await client.rpc("apply_pending_match_elos");
      if (error) throw new Error(authErrorMessage(error, "Bekleyen ELO sonuçları alınamadı."));
      const result = Array.isArray(data) ? data[0] : data;
      const matchesApplied = Number(result?.matches_applied ?? 0);
      const pointChange = Number(result?.point_change ?? 0);
      if (result) currentUserProfile.elo_rating = Number(result.new_elo ?? currentUserProfile.elo_rating);
      updateUIForLoggedInUser();
      if (matchesApplied > 0) {
        toast(`${matchesApplied} bekleyen maç işlendi · ${pointChange > 0 ? "+" : ""}${pointChange} ELO`, pointChange >= 0 ? "good" : "bad", 5200);
      }
      return {matchesApplied, pointChange, newElo: currentUserProfile.elo_rating};
    }

    async function deleteOwnAccount() {
      if (!currentUserProfile) return;
      const confirmed = window.confirm("Bunu yapmak istediğinize emin misiniz? Bu işlem geri alınamaz.");
      if (!confirmed) return;

      const client = requireSupabase();
      ui.deleteAccountBtn.disabled = true;
      setFormStatus(ui.deleteAccountStatus, "Hesap ve ilişkili veriler siliniyor…");
      try {
        await leaveRealtimeRoom(true);
        const {error} = await client.rpc("delete_own_account");
        if (error) throw new Error(authErrorMessage(error, "Hesap silinemedi."));

        try { await client.auth.signOut({scope: "local"}); } catch (_) {}
        state.auth.session = null;
        state.auth.user = null;
        currentUserProfile = null;
        recoveredEloUserId = null;
        reconnectSocket();
        renderAccount();
        closeAuth();
        toast("Hesabın ve ilişkili verilerin kalıcı olarak silindi.", "good", 5200);
      } catch (error) {
        setFormStatus(ui.deleteAccountStatus, error.message);
      } finally {
        ui.deleteAccountBtn.disabled = false;
      }
    }

    async function updateMatchElo(isWinner, matchId = state.session.matchId) {
      if (!currentUserProfile) throw new Error("ELO güncellemek için giriş yapmalısın.");
      if (!matchId) throw new Error("ELO güncellemesi için geçerli maç kimliği bulunamadı.");
      const client = requireSupabase();
      const {data, error} = await client.rpc("apply_match_elo", {p_match_id: String(matchId)});
      if (error) throw new Error(authErrorMessage(error, "ELO puanı güncellenemedi."));
      const result = Array.isArray(data) ? data[0] : data;
      if (!result) throw new Error("Supabase ELO sonucunu döndürmedi.");
      const pointChange = Number(result.point_change ?? 0);
      currentUserProfile.elo_rating = Number(result.new_elo ?? currentUserProfile.elo_rating);
      updateUIForLoggedInUser();
      const expectedDirection = isWinner ? pointChange >= 0 : pointChange <= 0;
      toast(`${pointChange > 0 ? "+" : ""}${pointChange} ELO · Yeni puanın ${currentUserProfile.elo_rating}`, expectedDirection && pointChange > 0 ? "good" : pointChange < 0 ? "bad" : "note", 4800);
      return {pointChange, newElo: currentUserProfile.elo_rating};
    }

    async function logoutUser() {
      const client = requireSupabase();
      await leaveRealtimeRoom(true);
      const {error} = await client.auth.signOut();
      if (error) throw new Error(authErrorMessage(error, "Oturum kapatılamadı."));
      state.auth.session = null;
      state.auth.user = null;
      currentUserProfile = null;
      recoveredEloUserId = null;
      reconnectSocket();
      renderAccount();
      closeAuth();
      toast("Oturum kapatıldı. Misafir olarak devam edebilirsin.", "note");
    }

    async function restoreAuth() {
      if (!supabase) {
        renderAccount();
        return;
      }
      const {data, error} = await supabase.auth.getSession();
      if (error) throw new Error(authErrorMessage(error, "Oturum bilgisi alınamadı."));
      state.auth.session = data.session;
      if (data.session?.user) await fetchUserProfile(data.session.user.id);
      else {
        currentUserProfile = null;
        recoveredEloUserId = null;
        state.auth.user = null;
        renderAccount();
      }
    }

    function initializeSupabaseAuth() {
      if (!supabase) {
        renderAccount();
        return Promise.resolve();
      }
      supabase.auth.onAuthStateChange((event, session) => {
        state.auth.session = session;
        if (session?.access_token) Promise.resolve(supabase.realtime?.setAuth?.(session.access_token)).catch(() => {});
        if (event === "SIGNED_OUT" || !session) {
          currentUserProfile = null;
          recoveredEloUserId = null;
          state.auth.user = null;
          renderAccount();
          return;
        }
        if (["SIGNED_IN", "USER_UPDATED", "TOKEN_REFRESHED", "INITIAL_SESSION"].includes(event)) {
          setTimeout(() => fetchUserProfile(session.user.id).then(() => {
            if (event === "SIGNED_IN" && location.hash) history.replaceState(null, "", `${location.pathname}${location.search}`);
          }).catch(error => toast(error.message, "bad", 5200)), 0);
        }
      });
      return restoreAuth().catch(error => toast(error.message, "bad", 5200));
    }

    async function submitLogin(event) {
      event.preventDefault();
      setFormStatus(ui.loginStatus);
      const identifier = clean(ui.loginIdentifier.value);
      const password = ui.loginPassword.value;
      if (!identifier || password.length < 8) return setFormStatus(ui.loginStatus, "Bilgilerini eksiksiz gir.");
      try {
        await loginUser(identifier, password);
        closeAuth();
        reconnectSocket();
        toast(`Hoş geldin, ${currentUserProfile.username}.`, "good");
        if (state.auth.pendingIntent === "ranked") {
          state.auth.pendingIntent = null;
          startRankedFlow();
        }
      } catch (error) {
        setFormStatus(ui.loginStatus, error.message);
      }
    }

    async function submitRegister(event) {
      event.preventDefault();
      setFormStatus(ui.registerStatus);
      const username = clean(ui.registerUsername.value);
      const email = clean(ui.registerEmail.value);
      const password = ui.registerPassword.value;
      const passwordConfirm = ui.registerPasswordConfirm.value;
      if (!ui.legalConsent.checked) return setFormStatus(ui.registerStatus, "Lütfen sözleşme ve KVKK metnini onaylayın.");
      if (password !== passwordConfirm) return setFormStatus(ui.registerStatus, "Şifreler eşleşmiyor.");
      if (password.length < 8) return setFormStatus(ui.registerStatus, "Şifre en az 8 karakter olmalı.");
      try {
        const payload = await registerUser(username, email, password, passwordConfirm, ui.legalConsent.checked);
        ui.verifyEmail.value = email;
        if (payload.session?.user) {
          state.auth.session = payload.session;
          await fetchUserProfile(payload.session.user.id);
          closeAuth();
          toast("Hesabın oluşturuldu ve oturumun açıldı.", "good");
          return;
        }
        showAuthPane("verify");
        setFormStatus(ui.verifyStatus, "Doğrulama bağlantısı gönderildi. Gelen kutunu ve spam klasörünü kontrol et.", true);
      } catch (error) {
        setFormStatus(ui.registerStatus, error.message);
      }
    }

    async function resendVerification() {
      const email = clean(ui.verifyEmail.value);
      if (!email) return setFormStatus(ui.verifyStatus, "Önce e-posta adresini gir.");
      try {
        const {error} = await requireSupabase().auth.resend({
          type: "signup",
          email,
          options: {emailRedirectTo: authRedirectUrl()}
        });
        if (error) throw new Error(authErrorMessage(error, "Bağlantı yeniden gönderilemedi."));
        setFormStatus(ui.verifyStatus, "Yeni doğrulama bağlantısı gönderildi.", true);
      } catch (error) {
        setFormStatus(ui.verifyStatus, error.message);
      }
    }

    async function logout() {
      try {
        await logoutUser();
      } catch (error) {
        toast(error.message, "bad");
      }
    }

    function renderSessionState() {
      const session = state.session;
      const duration = durationLabels[session.playMode === "ranked" ? 15 : session.duration];
      let detail = `${playModeLabels[session.playMode]} · ${duration}`;
      if (session.playMode === "bot") detail += ` · ${session.botDifficulty === "easy" ? "Kolay" : session.botDifficulty === "hard" ? "Zor" : "Orta"}`;
      ui.sessionSummary.textContent = detail;
      ui.playStateText.textContent = session.playMode === "bot" ? "BOT" : session.playMode === "ranked" ? "RANKED" : session.playMode === "private" ? "ONLINE" : "YEREL 2P";
      ui.playModeButtons.forEach(button => button.classList.toggle("active", button.dataset.playMode === session.playMode));
    }

    function focusGameTable() {
      document.querySelector(".game-card")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    }

    function selectPlayMode(mode) {
      if (mode === "ranked") return startRankedFlow();
      if (mode === "private") {
        state.session.pendingMode = "private";
        state.session.pendingDuration = 15;
        return startSelectedMode();
      }
      state.session.pendingMode = mode;
      state.session.pendingDuration = state.session.duration || 30;
      ui.durationButtons.forEach(button => button.classList.toggle("selected", Number(button.dataset.duration) === state.session.pendingDuration));
      ui.difficultyWrap.hidden = mode !== "bot";
      ui.durationLead.textContent = `${playModeLabels[mode]} modu için tur süresini seç.`;
      if (!ui.durationDialog.open) ui.durationDialog.showModal();
    }

    function startSelectedMode() {
      const session = state.session;
      const previousMode = session.playMode;
      session.playMode = session.pendingMode;
      session.duration = session.pendingDuration;
      session.matchId = null;
      session.opponent = null;
      session.localMark = "X";
      if (ui.durationDialog.open) ui.durationDialog.close();
      if (session.playMode === "private") return createPrivateRoom();
      if (["private", "ranked"].includes(previousMode)) leaveRealtimeRoom(true);
      session.roomCode = null;
      session.roomHost = false;
      renderSessionState();
      renderMode();
      newGame(false);
      toast(`${playModeLabels[session.playMode]} modu başladı.`, "note");
    }

    function requestNewMatch() {
      if (state.session.playMode === "ranked") {
        closeResultDialog();
        return startRankedFlow();
      }
      if (state.session.playMode === "private" && !state.session.roomHost) {
        closeResultDialog();
        toast("Yeni tahtayı oda sahibi başlatabilir.", "note");
        return;
      }
      newGame(true);
    }

    function returnToMainMenu() {
      closeResultDialog();
      closeDialog();
      stopTurnTimer();
      clearTimeout(botTimer);
      sendSocket({type: "cancel_queue"});
      void leaveRealtimeRoom(false).catch(() => {});

      state.session.playMode = "local";
      state.session.pendingMode = "local";
      state.session.duration = 0;
      state.session.pendingDuration = 30;
      state.session.roomCode = null;
      state.session.roomHost = false;
      state.session.matchId = null;
      state.session.opponent = null;
      state.session.localMark = "X";
      state.session.lastWinnerMark = null;
      state.session.resultReason = "";
      state.score = {X: 0, O: 0};
      state.round = 0;
      renderSessionState();
      renderMode();
      if (state.players.length) newGame(false);

      document.querySelector(".play-lobby")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
      toast("Ana menüye döndün; yeni oyun türünü seçebilirsin.", "note");
    }

    function stopTurnTimer() {
      clearInterval(turnTimerId);
      turnTimerId = null;
      state.session.turnDeadline = 0;
    }

    function startTurnTimer(deadline = null) {
      stopTurnTimer();
      if (state.gameOver) return;
      const online = ["private", "ranked"].includes(state.session.playMode);
      const seconds = online ? 15 : state.session.duration;
      if (!seconds) {
        ui.turnTimer.textContent = "∞";
        ui.turnTimer.classList.remove("danger");
        return;
      }
      const token = ++state.session.turnToken;
      const suppliedDeadline = Number(deadline);
      state.session.turnDeadline = Number.isFinite(suppliedDeadline) && suppliedDeadline > Date.now()
        ? suppliedDeadline
        : Date.now() + seconds * 1000;
      const tick = () => {
        if (token !== state.session.turnToken || state.gameOver) return stopTurnTimer();
        const remaining = Math.max(0, Math.ceil((state.session.turnDeadline - Date.now()) / 1000));
        ui.turnTimer.textContent = `${remaining}s`;
        ui.turnTimer.classList.toggle("danger", remaining <= 5);
        if (remaining <= 0) handleTurnTimeout(token);
      };
      tick();
      turnTimerId = setInterval(tick, 250);
    }

    function handleTurnTimeout(token) {
      if (token !== state.session.turnToken || state.gameOver) return;
      if (!isHumanTurn() && state.session.playMode !== "local") {
        stopTurnTimer();
        return;
      }
      const playedBy = state.current;
      const index = state.selected ?? state.cells.findIndex(cell => !cell);
      closeDialog();
      stopTurnTimer();
      if (state.session.playMode === "ranked") {
        sendSocket({type: "ranked_answer", match_id: state.session.matchId, index, player_id: null});
        return;
      }
      commitFailedMove(index, playedBy, "Süre doldu");
    }

    const BOT_ACCURACY = {easy: 1 / 3, medium: 1 / 2, hard: 4 / 5};

    function chooseBotIndex(mark = botSymbol()) {
      const openCells = state.cells.map((cell, index) => cell ? -1 : index).filter(index => index >= 0);
      if (!openCells.length) return -1;
      const opponent = mark === "X" ? "O" : "X";
      const completingMove = targetMark => wins.find(line => {
        const marks = line.map(index => state.cells[index]?.mark || null);
        return marks.filter(value => value === targetMark).length === 2
          && marks.filter(value => value === null).length === 1;
      });
      const ownWin = completingMove(mark);
      if (ownWin) return ownWin.find(index => !state.cells[index]);
      const forcedBlock = completingMove(opponent);
      if (forcedBlock) return forcedBlock.find(index => !state.cells[index]);

      const preference = [4, 0, 2, 6, 8, 1, 3, 5, 7];
      let bestIndex = openCells[0];
      let bestScore = -Infinity;
      for (const index of preference.filter(position => openCells.includes(position))) {
        let score = index === 4 ? 5 : [0, 2, 6, 8].includes(index) ? 2 : 0;
        for (const line of wins.filter(indices => indices.includes(index))) {
          const otherMarks = line.filter(position => position !== index).map(position => state.cells[position]?.mark || null);
          if (otherMarks.includes(opponent)) continue;
          const ownCount = otherMarks.filter(value => value === mark).length;
          score += ownCount === 1 ? 12 : 3;
        }
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      }
      return bestIndex;
    }

    function scheduleBotTurn() {
      clearTimeout(botTimer);
      const mark = botSymbol();
      if (state.gameOver || state.session.playMode !== "bot" || state.current !== mark) return;
      const token = state.session.turnToken;
      botTimer = setTimeout(() => {
        if (state.gameOver || state.current !== mark || token !== state.session.turnToken) return;
        const index = chooseBotIndex(mark);
        if (index < 0) return;
        const row = state.rows[Math.floor(index / 3)];
        const col = state.cols[index % 3];
        const answers = state.pairPlayers.get(pairKey(row, col)) || [];
        const success = answers.length && Math.random() < BOT_ACCURACY[state.session.botDifficulty];
        if (success) commitCorrectMove(index, answers[Math.floor(Math.random() * answers.length)], mark);
        else commitFailedMove(index, mark, "Bot pas geçti");
      }, 650);
    }

    function sendSocket(payload) {
      const socket = state.network.socket;
      if (!socket || socket.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(payload));
      return true;
    }

    function reconnectSocket() {
      const socket = state.network.socket;
      clearTimeout(state.network.reconnectTimer);
      state.network.reconnectTimer = null;
      state.network.reconnectAttempts = 0;
      if (socket) socket.close(1000, "Oturum yenilendi");
      state.network.socket = null;
      state.network.connecting = null;
      state.network.status = "offline";
    }

    function scheduleRankedReconnect() {
      if (
        state.network.reconnectTimer
        || state.session.playMode !== "ranked"
        || !state.session.matchId
        || state.gameOver
      ) return;
      const delay = Math.min(750 * (2 ** state.network.reconnectAttempts), 4_000);
      state.network.reconnectAttempts += 1;
      ui.turnHint.textContent = `Bağlantı yenileniyor… (${state.network.reconnectAttempts})`;
      state.network.reconnectTimer = setTimeout(() => {
        state.network.reconnectTimer = null;
        ensureSocket().catch(() => scheduleRankedReconnect());
      }, delay);
    }

    function ensureSocket() {
      if (state.network.socket?.readyState === WebSocket.OPEN) return Promise.resolve(state.network.socket);
      if (state.network.connecting) return state.network.connecting;
      state.network.connecting = new Promise((resolve, reject) => {
        const protocol = location.protocol === "https:" ? "wss:" : "ws:";
        const socket = new WebSocket(`${protocol}//${location.host}/ws`);
        state.network.socket = socket;
        state.network.status = "connecting";
        socket.addEventListener("open", () => {
          state.network.status = "online";
          state.network.connecting = null;
          state.network.reconnectAttempts = 0;
          const accessToken = state.auth.session?.access_token;
          if (accessToken) {
            socket.send(JSON.stringify({
              type: "authenticate",
              token: accessToken,
              resume_match_id: state.session.playMode === "ranked" ? state.session.matchId : null
            }));
          }
          resolve(socket);
        }, {once: true});
        socket.addEventListener("message", event => {
          try { handleSocketMessage(JSON.parse(event.data)); }
          catch (_) { toast("Sunucudan geçersiz gerçek zamanlı mesaj geldi.", "bad"); }
        });
        socket.addEventListener("close", () => {
          if (state.network.socket !== socket) return;
          state.network.status = "offline";
          state.network.socket = null;
          state.network.connecting = null;
          if (state.session.playMode === "ranked" && state.session.matchId && !state.gameOver) {
            scheduleRankedReconnect();
          } else if (state.session.playMode === "private" && !state.gameOver) {
            ui.turnHint.textContent = "Bağlantı kesildi";
          }
        });
        socket.addEventListener("error", () => {
          if (state.network.socket !== socket) return;
          state.network.connecting = null;
          reject(new Error("Gerçek zamanlı sunucuya bağlanılamadı."));
        }, {once: true});
      });
      return state.network.connecting;
    }

    function realtimeEventId(prefix = "event") {
      const realtime = state.network.realtime;
      realtime.eventCounter += 1;
      return `${prefix}-${realtime.clientId}-${Date.now()}-${realtime.eventCounter}`;
    }

    function rememberRealtimeEvent(eventId) {
      if (!eventId) return true;
      const seen = state.network.realtime.seenEvents;
      if (seen.has(eventId)) return false;
      seen.add(eventId);
      if (seen.size > 96) seen.delete(seen.values().next().value);
      return true;
    }

    function realtimePayload(message) {
      return message?.payload && typeof message.payload === "object" ? message.payload : message;
    }

    function sendRealtime(event, payload = {}) {
      const realtime = state.network.realtime;
      if (!realtime.channel || realtime.status !== "subscribed") return false;
      const envelope = {
        ...payload,
        room_id: realtime.roomId,
        event_id: payload.event_id || realtimeEventId(event),
        sent_at: Date.now()
      };
      Promise.resolve(realtime.channel.send({type: "broadcast", event, payload: envelope}))
        .then(status => {
          if (status && !["ok", "timed out"].includes(String(status).toLowerCase())) {
            console.warn("Supabase Broadcast durumu:", status);
          }
        })
        .catch(() => toast("Canlı oyun mesajı gönderilemedi; bağlantı kontrol ediliyor.", "bad", 3600));
      return true;
    }

    function finishOnlineForfeit(localWon, reason = "Rakip bağlantıdan ayrıldı") {
      if (state.gameOver || !["private", "ranked"].includes(state.session.playMode)) return;
      const winnerMark = localWon ? state.session.localMark : (state.session.localMark === "X" ? "O" : "X");
      state.gameOver = true;
      state.session.lastWinnerMark = winnerMark;
      state.session.resultReason = reason;
      state.score[winnerMark] += 1;
      closeDialog();
      stopTurnTimer();
      renderBoard();
      renderTurn();
      ui.turnTitle.textContent = `${playerName(winnerMark)} hükmen kazandı`;
      ui.turnHint.textContent = reason;
      scheduleResultDialog(winnerMark, 220);
      toast(localWon ? `${reason}. Maçı hükmen kazandın.` : `${reason}. Maçı hükmen kaybettin.`, localWon ? "good" : "bad", 5200);
    }

    function handleRealtimeMatchEnd(message) {
      const payload = realtimePayload(message);
      if (!payload || payload.match_id && payload.match_id !== state.session.matchId) return;
      if (payload.result === "draw") {
        if (state.gameOver) return;
        state.gameOver = true;
        state.session.lastWinnerMark = null;
        state.session.resultReason = payload.reason || "Online maç berabere tamamlandı.";
        stopTurnTimer();
        renderBoard();
        scheduleResultDialog(null, 180);
        return;
      }
      if (payload.winner_mark && !state.gameOver) {
        finishOnlineForfeit(
          payload.winner_mark === state.session.localMark,
          payload.reason || "Rakip bağlantıdan ayrıldı"
        );
      }
    }

    function handleRealtimePresenceJoin(message) {
      const realtime = state.network.realtime;
      const presences = message?.newPresences || [];
      const opponentJoined = presences.some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentJoined) return;
      clearTimeout(realtime.leaveTimer);
      realtime.peerSeen = true;
      if (state.session.playMode === "private" && state.session.roomHost) {
        setTimeout(broadcastBoardSync, 80);
      }
    }

    function handleRealtimePresenceSync() {
      const realtime = state.network.realtime;
      const presenceState = realtime.channel?.presenceState?.() || {};
      const opponentPresent = Object.values(presenceState)
        .flat()
        .some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentPresent) return;
      const wasSeen = realtime.peerSeen;
      clearTimeout(realtime.leaveTimer);
      realtime.peerSeen = true;
      if (!wasSeen && state.session.playMode === "private" && state.session.roomHost) {
        setTimeout(broadcastBoardSync, 80);
      }
    }

    function handleRealtimePresenceLeave(message) {
      const realtime = state.network.realtime;
      if (realtime.leaving || !realtime.peerSeen || state.gameOver) return;
      const presences = message?.leftPresences || [];
      const opponentLeft = presences.some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentLeft) return;
      clearTimeout(realtime.leaveTimer);
      realtime.leaveTimer = setTimeout(() => finishOnlineForfeit(true, "Rakibin bağlantısı kesildi"), 900);
    }

    async function leaveRealtimeRoom(notifyPeer = false) {
      const realtime = state.network.realtime;
      const channel = realtime.channel;
      if (!channel) return;
      realtime.leaving = true;
      clearTimeout(realtime.leaveTimer);
      if (notifyPeer && realtime.peerSeen && !state.gameOver && realtime.status === "subscribed") {
        sendRealtime("player_left", {reason: "Rakip maçtan ayrıldı"});
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      try { await channel.untrack?.(); } catch (_) {}
      try { await supabase?.removeChannel?.(channel); } catch (_) {}
      realtime.channel = null;
      realtime.roomId = null;
      realtime.topic = null;
      realtime.status = "idle";
      realtime.peerSeen = false;
      realtime.leaving = false;
      realtime.seenEvents = new Set();
    }

    async function joinRealtimeRoom(roomId, privateChannel = false) {
      const client = requireSupabase();
      const realtime = state.network.realtime;
      const normalizedRoomId = clean(roomId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
      if (!normalizedRoomId) throw new Error("Geçerli bir Realtime oda kimliği bulunamadı.");
      if (realtime.roomId === normalizedRoomId && realtime.status === "subscribed") return realtime.channel;
      await leaveRealtimeRoom(false);
      if (typeof client.channel !== "function") {
        realtime.status = "fallback";
        return null;
      }
      if (privateChannel && state.auth.session?.access_token) {
        await Promise.resolve(client.realtime?.setAuth?.(state.auth.session.access_token));
      }

      const topic = `room_${normalizedRoomId}`;
      const channel = client.channel(topic, {
        config: {
          private: Boolean(privateChannel),
          broadcast: {self: false, ack: true},
          presence: {key: realtime.clientId}
        }
      });
      realtime.channel = channel;
      realtime.roomId = normalizedRoomId;
      realtime.topic = topic;
      realtime.status = "connecting";
      realtime.peerSeen = false;
      realtime.seenEvents = new Set();

      channel
        .on("broadcast", {event: "move"}, message => {
          const payload = realtimePayload(message);
          if (!payload) return;
          if (state.session.playMode === "ranked") applyRankedMove(payload);
          else if (rememberRealtimeEvent(payload.event_id)) applyRemoteMove(payload);
        })
        .on("broadcast", {event: "board_sync"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          applyNetworkBoard(payload, state.session.playMode === "ranked" ? "Ranked" : "Özel Oda");
        })
        .on("broadcast", {event: "turn_sync"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id) || payload.current !== state.current) return;
          startTurnTimer(payload.deadline);
        })
        .on("broadcast", {event: "mode_change"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          handlePrivateModeControl(payload);
        })
        .on("broadcast", {event: "match_end"}, handleRealtimeMatchEnd)
        .on("broadcast", {event: "player_left"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          finishOnlineForfeit(true, payload.reason || "Rakip maçtan ayrıldı");
        })
        .on("presence", {event: "sync"}, handleRealtimePresenceSync)
        .on("presence", {event: "join"}, handleRealtimePresenceJoin)
        .on("presence", {event: "leave"}, handleRealtimePresenceLeave);

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          if (realtime.channel !== channel || realtime.status === "subscribed") return;
          realtime.status = "error";
          reject(new Error("Supabase Realtime odasına bağlanılamadı."));
        }, 8_000);
        channel.subscribe(async (status, error) => {
          if (realtime.channel !== channel) return;
          if (status === "SUBSCRIBED") {
            clearTimeout(timeout);
            realtime.status = "subscribed";
            try {
              await channel.track({
                client_id: realtime.clientId,
                username: state.auth.user?.username || "Misafir",
                mark: state.session.localMark,
                joined_at: new Date().toISOString()
              });
            } catch (_) {}
            resolve(channel);
          } else if (["CHANNEL_ERROR", "TIMED_OUT"].includes(status)) {
            clearTimeout(timeout);
            realtime.status = "error";
            reject(new Error(error?.message || "Supabase Realtime bağlantısı kesildi."));
          } else if (status === "CLOSED") {
            realtime.status = "closed";
          }
        });
      });
    }

    function renderRoomLink() {
      ui.roomLink.textContent = state.session.linkVisible ? state.session.inviteUrl : "••••••••";
      ui.toggleRoomLinkBtn.textContent = state.session.linkVisible ? "◌" : "◉";
      ui.toggleRoomLinkBtn.setAttribute("aria-label", state.session.linkVisible ? "Bağlantıyı gizle" : "Bağlantıyı göster");
    }

    async function createPrivateRoom() {
      await leaveRealtimeRoom(true);
      pendingOutgoingModeChange = null;
      pendingIncomingModeChange = null;
      state.session.roomHost = true;
      state.session.localMark = "X";
      state.session.duration = 15;
      state.session.roomCode = null;
      state.session.inviteUrl = "";
      state.session.linkVisible = false;
      renderSessionState();
      newGame(false);
      ui.roomStatus.textContent = "Güvenli davet bağlantısı oluşturuluyor…";
      renderRoomLink();
      if (!ui.roomDialog.open) ui.roomDialog.showModal();
      try {
        await ensureSocket();
        sendSocket({type: "create_room", duration: 15});
      } catch (error) {
        ui.roomStatus.textContent = error.message;
      }
    }

    async function joinPrivateRoom(code) {
      await leaveRealtimeRoom(true);
      pendingOutgoingModeChange = null;
      pendingIncomingModeChange = null;
      state.session.playMode = "private";
      state.session.duration = 15;
      state.session.roomHost = false;
      state.session.localMark = "O";
      state.session.roomCode = clean(code).toUpperCase();
      state.session.inviteUrl = location.href;
      state.session.linkVisible = false;
      renderSessionState();
      ui.roomStatus.textContent = "Özel odaya bağlanılıyor…";
      renderRoomLink();
      // A guest arriving through an invite should enter the game immediately,
      // rather than being stopped by the host's invite dialog.
      focusGameTable();
      try {
        await ensureSocket();
        sendSocket({type: "join_room", code: state.session.roomCode});
      } catch (error) {
        ui.roomStatus.textContent = error.message;
      }
    }

    async function copyRoomLink() {
      if (!state.session.inviteUrl) return;
      try {
        await navigator.clipboard.writeText(state.session.inviteUrl);
      } catch (_) {
        const area = document.createElement("textarea");
        area.value = state.session.inviteUrl;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      toast("Davet bağlantısı panoya kopyalandı.", "good");
    }

    function broadcastBoardSync() {
      if (state.session.playMode !== "private" || !state.session.roomHost || !state.session.roomCode || !state.rows.length) return;
      const payload = {
        kind: "board_sync", mode: state.mode, rows: state.rows, cols: state.cols,
        cells: state.cells, round: state.round, current: state.current,
        deadline: state.session.turnDeadline,
        event_id: realtimeEventId("board")
      };
      sendRealtime("board_sync", payload);
      sendSocket({type: "room_move", payload});
    }

    function sendPrivateModeControl(payload) {
      if (state.session.playMode !== "private" || !state.session.roomCode) return false;
      const control = {...payload, event_id: realtimeEventId("mode")};
      const realtimeSent = sendRealtime("mode_change", control);
      const socketSent = sendSocket({type: "room_move", payload: control});
      return realtimeSent || socketSent;
    }

    function requestPrivateModeChange(mode) {
      if (pendingOutgoingModeChange) {
        toast("Önceki mod değişikliği isteğine yanıt bekleniyor.", "note");
        return;
      }
      const requestId = globalThis.crypto?.randomUUID?.() || `mode-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      pendingOutgoingModeChange = {id: requestId, mode};
      if (!sendPrivateModeControl({kind: "mode_change_request", request_id: requestId, mode})) {
        pendingOutgoingModeChange = null;
        toast("Mod değişikliği isteği gönderilemedi; bağlantını kontrol et.", "bad");
        return;
      }
      toast(`${modeLabels[mode]} için rakibinin onayı bekleniyor.`, "note", 4200);
    }

    function handlePrivateModeControl(payload) {
      if (state.session.playMode !== "private") return;
      const mode = String(payload?.mode || "");
      if (!Object.hasOwn(modeLabels, mode)) return;

      if (payload.kind === "mode_change_request") {
        const requestId = String(payload.request_id || "");
        if (!requestId || mode === state.mode) return;
        pendingIncomingModeChange = {id: requestId, mode};
        ui.modeChangeCopy.textContent = `Rakibin ${modeLabels[mode]} moduna geçmek istiyor. Yeni bir tahta açılacak; onaylıyor musun?`;
        if (!ui.modeChangeDialog.open) ui.modeChangeDialog.showModal();
        return;
      }

      if (payload.kind !== "mode_change_response" || !pendingOutgoingModeChange) return;
      if (String(payload.request_id || "") !== pendingOutgoingModeChange.id) return;
      const request = pendingOutgoingModeChange;
      pendingOutgoingModeChange = null;
      if (!payload.accepted) {
        toast(`${modeLabels[request.mode]} isteği rakibin tarafından reddedildi.`, "note");
        return;
      }
      if (state.session.roomHost && !payload.host_applies) {
        applyMode(request.mode, false);
      }
      toast(`${modeLabels[request.mode]} isteği onaylandı.`, "good");
    }

    function respondToPrivateModeChange(accepted) {
      const request = pendingIncomingModeChange;
      if (!request) return;
      pendingIncomingModeChange = null;
      if (ui.modeChangeDialog.open) ui.modeChangeDialog.close();
      const hostApplies = Boolean(accepted && state.session.roomHost);
      sendPrivateModeControl({
        kind: "mode_change_response",
        request_id: request.id,
        mode: request.mode,
        accepted: Boolean(accepted),
        host_applies: hostApplies
      });
      if (!accepted) {
        toast("Mod değişikliği isteğini reddettin.", "note");
        return;
      }
      if (hostApplies) applyMode(request.mode, false);
      toast(`${modeLabels[request.mode]} modu onaylandı.`, "good");
    }

    function broadcastGameEvent(payload) {
      if (state.session.playMode !== "private") return;
      const index = Number(payload.index);
      const move = {
        ...payload,
        event_id: payload.event_id || realtimeEventId("move"),
        row: Number.isInteger(index) && index >= 0 ? Math.floor(index / 3) : -1,
        col: Number.isInteger(index) && index >= 0 ? index % 3 : -1,
        symbol: payload.mark,
        next_symbol: payload.mark === "X" ? "O" : "X"
      };
      sendRealtime("move", move);
      sendRealtime("turn_sync", {
        current: move.next_symbol,
        deadline: move.deadline,
        event_id: `${move.event_id}:turn`
      });
      sendSocket({type: "room_move", payload: move});
    }

    function applyNetworkBoard(board, source = "Online") {
      if (!board?.rows?.length || !board?.cols?.length) return;
      closeResultDialog();
      stopTurnTimer();
      if (Object.hasOwn(modeLabels, board.mode) && board.mode !== state.mode) {
        state.mode = board.mode;
        renderMode();
        syncModeUrl();
      }
      state.rows = board.rows;
      state.cols = board.cols;
      state.cells = Array.isArray(board.cells) && board.cells.length === 9
        ? board.cells.map(move => move && ["X", "O"].includes(move.mark) ? {mark: move.mark, player: clean(move.player)} : null)
        : Array(9).fill(null);
      state.current = board.current || "X";
      state.selected = null;
      state.gameOver = false;
      state.lastMove = null;
      state.round = Number(board.round || state.round + 1);
      ui.round.textContent = `Maç ${String(state.round).padStart(2,"0")} · ${modeLabels[state.mode]} · ${source}`;
      renderBoard();
      renderTurn();
      renderSessionState();
      startTurnTimer(board.deadline);
    }

    function applyRemoteMove(payload) {
      const mark = payload?.symbol || payload?.mark;
      const derivedIndex = Number.isInteger(Number(payload?.row)) && Number.isInteger(Number(payload?.col))
        ? Number(payload.row) * 3 + Number(payload.col)
        : Number(payload?.index);
      if (!payload || state.gameOver || mark !== state.current || !Number.isInteger(derivedIndex) || derivedIndex < 0 || derivedIndex > 8) return;
      if (payload.kind === "answer" && !state.cells[derivedIndex]) {
        commitCorrectMove(derivedIndex, clean(payload.player), mark, true, payload.deadline);
      } else if (payload.kind === "pass") {
        commitFailedMove(derivedIndex, mark, payload.timeout ? "Rakibin süresi doldu" : "Rakip pas geçti", true, payload.deadline);
      }
    }

    function applyRankedMove(message) {
      if (message.match_id !== state.session.matchId || state.gameOver) return;
      if (message.event_id && !rememberRealtimeEvent(message.event_id)) return;
      const index = Number.isInteger(Number(message.row)) && Number.isInteger(Number(message.col))
        ? Number(message.row) * 3 + Number(message.col)
        : Number(message.index);
      const mark = message.symbol || message.mark;
      if (message.correct) commitCorrectMove(index, clean(message.player), mark, true, message.deadline);
      else commitFailedMove(index, mark, message.timeout ? "Süre doldu" : "Cevap geçersiz", true, message.deadline);
    }

    function handleSocketMessage(message) {
      if (!message || typeof message !== "object") return;
      if (message.type === "room_created") {
        state.session.roomCode = message.code;
        const url = new URL(location.href);
        url.searchParams.set("room", message.code);
        state.session.inviteUrl = url.href;
        ui.roomStatus.textContent = `Oda ${message.code} hazır. Arkadaşının bağlantıyı açması bekleniyor.`;
        renderRoomLink();
        joinRealtimeRoom(message.code, false).catch(error => {
          ui.roomStatus.textContent = `${error.message} WebSocket yedek bağlantısı etkin.`;
        });
      } else if (message.type === "room_ready") {
        state.session.duration = 15;
        const opponentName = message.opponent || "Arkadaşın";
        state.session.opponent = {username: opponentName};
        ui.roomStatus.textContent = `${opponentName} odaya katıldı. Maç hazır!`;
        renderSessionState();
        if (ui.roomDialog.open) ui.roomDialog.close();
        focusGameTable();
        joinRealtimeRoom(message.code || state.session.roomCode, false)
          .then(() => { if (state.session.roomHost) broadcastBoardSync(); })
          .catch(() => { if (state.session.roomHost) broadcastBoardSync(); });
        toast("Arkadaşın odaya katıldı.", "good");
      } else if (message.type === "room_move") {
        const payload = message.payload;
        if (payload?.event_id && !rememberRealtimeEvent(payload.event_id)) return;
        if (payload?.kind === "mode_change_request" || payload?.kind === "mode_change_response") {
          handlePrivateModeControl(payload);
        } else if (payload?.kind === "board_sync") {
          applyNetworkBoard(payload, "Özel Oda");
        } else {
          applyRemoteMove(payload);
        }
      } else if (message.type === "room_peer_left") {
        ui.roomStatus.textContent = message.message;
        finishOnlineForfeit(true, message.message || "Rakip odadan ayrıldı");
      } else if (message.type === "queue_status") {
        ui.queueText.textContent = message.message || "Rakip aranıyor…";
      } else if (["match_found", "match_resumed"].includes(message.type)) {
        state.session.playMode = "ranked";
        state.session.duration = 15;
        state.session.matchId = message.match_id;
        state.session.eloSettled = false;
        state.session.localMark = message.side === "A" ? "X" : "O";
        state.session.opponent = message.opponent;
        if (Object.hasOwn(modeLabels, message.league_mode) && message.league_mode !== state.mode) {
          state.mode = message.league_mode;
          renderMode();
          syncModeUrl();
        }
        if (ui.queueDialog.open) ui.queueDialog.close();
        renderSessionState();
        applyNetworkBoard({...message.board, deadline: message.deadline}, "Ranked");
        joinRealtimeRoom(message.room_id || message.match_id, message.realtime_private !== false)
          .catch(error => toast(`${error.message} WebSocket yedek bağlantısı kullanılıyor.`, "note", 4200));
        toast(
          message.type === "match_resumed"
            ? `${message.opponent.username} ile maç bağlantısı yenilendi.`
            : `${message.opponent.username} ile eşleştin.`,
          "good"
        );
      } else if (message.type === "ranked_session_lost") {
        if (message.match_id !== state.session.matchId) return;
        stopTurnTimer();
        state.gameOver = true;
        state.session.matchId = null;
        state.session.resultReason = message.message;
        renderBoard();
        renderTurn();
        ui.turnTitle.textContent = "Ranked maç iptal edildi";
        ui.turnHint.textContent = "Yeni Maç ile tekrar sıraya girebilirsin";
        toast(message.message, "note", 6200);
      } else if (message.type === "ranked_move") {
        applyRankedMove(message);
      } else if (message.type === "ranked_result") {
        if (!state.gameOver && ["win", "loss"].includes(message.result)) {
          finishOnlineForfeit(message.result === "win", message.reason || "Online maç hükmen tamamlandı");
        }
        if (message.result === "draw") {
          toast("Rekabetçi maç berabere bitti; ELO değişmedi.", "note", 4200);
        } else if (!state.session.eloSettled && ["win", "loss"].includes(message.result)) {
          state.session.eloSettled = true;
          updateMatchElo(message.result === "win", message.match_id || state.session.matchId).catch(error => {
            state.session.eloSettled = false;
            toast(error.message, "bad", 5200);
          });
        }
      } else if (message.type === "auth_required") {
        if (ui.queueDialog.open) ui.queueDialog.close();
        state.auth.pendingIntent = "ranked";
        openAuth("login");
      } else if (["error", "server_error", "server_config_error"].includes(message.type)) {
        toast(message.message || "Online işlem başarısız.", "bad", 4200);
        if (ui.roomDialog.open) ui.roomStatus.textContent = message.message;
      }
    }

    async function startRankedFlow() {
      if (!state.auth.user) {
        state.auth.pendingIntent = "ranked";
        ui.authLead.textContent = "Rekabetçi moda katılmak için giriş yap veya doğrulanmış bir hesap oluştur.";
        return openAuth("login");
      }
      if (state.network.realtime.roomId && state.network.realtime.roomId !== state.session.matchId) {
        await leaveRealtimeRoom(true);
      }
      closeResultDialog();
      state.session.playMode = "ranked";
      state.session.duration = 15;
      state.session.roomCode = null;
      renderSessionState();
      renderMode();
      ui.queueText.textContent = `${modeLabels[state.mode]} kuyruğunda ${state.auth.user.elo_rating} ELO seviyene yakın bir rakip aranıyor. Tur süresi sabit 15 saniye.`;
      if (!ui.queueDialog.open) ui.queueDialog.showModal();
      try {
        await ensureSocket();
        sendSocket({type: "queue_ranked", league_mode: state.mode});
      } catch (error) {
        if (ui.queueDialog.open) ui.queueDialog.close();
        toast(error.message, "bad");
      }
    }

    function cancelRankedQueue() {
      sendSocket({type: "cancel_queue"});
      if (ui.queueDialog.open) ui.queueDialog.close();
      if (!state.session.matchId) {
        state.session.playMode = "local";
        state.session.duration = 0;
        renderSessionState();
        renderMode();
        if (state.players.length) newGame(false);
      }
    }

    async function handleRoomInvite() {
      const code = new URL(location.href).searchParams.get("room");
      if (code) await joinPrivateRoom(code);
    }

    let toastTimer;
    let moveAnimationTimer;
    let resultTimer;
    let turnTimerId;
    let botTimer;
    function toast(message, type = "note", duration = 2500) {
      clearTimeout(toastTimer);
      ui.toast.innerHTML = `<div class="toast ${type}">${escapeHtml(message)}</div>`;
      toastTimer = setTimeout(() => { ui.toast.innerHTML = ""; }, duration);
    }

    ui.newBtn.addEventListener("click", requestNewMatch);
    ui.replayBtn.addEventListener("click", requestNewMatch);
    ui.resultMenuBtn.addEventListener("click", returnToMainMenu);
    ui.modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));
    ui.acceptModeChangeBtn.addEventListener("click", () => respondToPrivateModeChange(true));
    ui.rejectModeChangeBtn.addEventListener("click", () => respondToPrivateModeChange(false));
    ui.playModeButtons.forEach(button => button.addEventListener("click", () => selectPlayMode(button.dataset.playMode)));
    ui.accountBtn.addEventListener("click", () => openAuth("login"));
    ui.identityChip.addEventListener("click", () => { if (state.auth.user) openAuth("profile"); });
    ui.leaderboardBtn.addEventListener("click", openLeaderboard);
    ui.leaderboardCloseBtn.addEventListener("click", () => ui.leaderboardDialog.close());
    ui.leaderboardDialog.addEventListener("click", event => { if (event.target === ui.leaderboardDialog) ui.leaderboardDialog.close(); });
    ui.authTabButtons.forEach(button => button.addEventListener("click", () => showAuthPane(button.dataset.authTab)));
    ui.authCloseBtn.addEventListener("click", closeAuth);
    ui.loginForm.addEventListener("submit", submitLogin);
    ui.registerForm.addEventListener("submit", submitRegister);
    ui.legalConsent.addEventListener("change", () => {
      if (ui.legalConsent.checked && ui.registerStatus.textContent === "Lütfen sözleşme ve KVKK metnini onaylayın.") {
        setFormStatus(ui.registerStatus);
      }
    });
    document.querySelectorAll("[data-legal-open]").forEach(link => link.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const legalDialog = el(link.dataset.legalOpen);
      if (legalDialog && !legalDialog.open) legalDialog.showModal();
    }));
    document.querySelectorAll("[data-legal-close]").forEach(button => button.addEventListener("click", () => {
      const legalDialog = button.closest("dialog");
      if (legalDialog?.open) legalDialog.close();
    }));
    document.querySelectorAll(".legal-dialog").forEach(legalDialog => {
      legalDialog.addEventListener("click", event => { if (event.target === legalDialog) legalDialog.close(); });
      legalDialog.addEventListener("cancel", event => { event.preventDefault(); legalDialog.close(); });
    });
    ui.resendCodeBtn.addEventListener("click", resendVerification);
    ui.backToLoginBtn.addEventListener("click", () => {
      ui.loginIdentifier.value = clean(ui.verifyEmail.value);
      showAuthPane("login");
    });
    ui.logoutBtn.addEventListener("click", logout);
    ui.headerLogoutBtn.addEventListener("click", logout);
    ui.deleteAccountBtn.addEventListener("click", deleteOwnAccount);
    ui.acceptCookieBtn.addEventListener("click", acceptCookieConsent);
    ui.durationButtons.forEach(button => button.addEventListener("click", () => {
      state.session.pendingDuration = Number(button.dataset.duration);
      ui.durationButtons.forEach(item => item.classList.toggle("selected", item === button));
    }));
    ui.difficultyButtons.forEach(button => button.addEventListener("click", () => {
      state.session.botDifficulty = button.dataset.difficulty;
      ui.difficultyButtons.forEach(item => item.classList.toggle("selected", item === button));
    }));
    ui.startModeBtn.addEventListener("click", startSelectedMode);
    ui.durationCloseBtn.addEventListener("click", () => ui.durationDialog.close());
    ui.roomCloseBtn.addEventListener("click", () => ui.roomDialog.close());
    ui.toggleRoomLinkBtn.addEventListener("click", () => {
      state.session.linkVisible = !state.session.linkVisible;
      renderRoomLink();
    });
    ui.copyRoomLinkBtn.addEventListener("click", copyRoomLink);
    ui.cancelQueueBtn.addEventListener("click", cancelRankedQueue);
    ui.form.addEventListener("submit", submitAnswer);
    ui.input.addEventListener("input", () => {
      state.chosenPlayerId = null;
      ui.error.textContent = "";
      renderSuggestions(ui.input.value);
    });
    ui.input.addEventListener("focus", () => {
      if (clean(ui.input.value) && !state.chosenPlayerId) renderSuggestions(ui.input.value);
    });
    ui.input.addEventListener("blur", () => setTimeout(hideSuggestions, 100));
    ui.input.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (ui.suggestions.hidden) renderSuggestions(ui.input.value);
        if (!state.suggestions.length) return;
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = state.suggestionIndex < 0
          ? (direction > 0 ? 0 : state.suggestions.length - 1)
          : state.suggestionIndex + direction;
        setSuggestionIndex(nextIndex);
      } else if (event.key === "Enter" && !ui.suggestions.hidden && state.suggestions.length) {
        event.preventDefault();
        chooseSuggestion(state.suggestionIndex >= 0 ? state.suggestionIndex : 0);
      } else if (event.key === "Escape" && !ui.suggestions.hidden) {
        event.preventDefault();
        event.stopPropagation();
        hideSuggestions();
      }
    });
    ui.closeBtn.addEventListener("click", closeDialog);
    ui.cancelBtn.addEventListener("click", closeDialog);
    ui.dialog.addEventListener("click", event => { if (event.target === ui.dialog) closeDialog(); });
    ui.dialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(); });
    ui.resultDialog.addEventListener("cancel", event => event.preventDefault());
    ui.authDialog.addEventListener("cancel", event => { event.preventDefault(); closeAuth(); });
    ui.queueDialog.addEventListener("cancel", event => { event.preventDefault(); cancelRankedQueue(); });
    ui.modeChangeDialog.addEventListener("cancel", event => {
      event.preventDefault();
      respondToPrivateModeChange(false);
    });
    window.addEventListener("pagehide", () => {
      if (["private", "ranked"].includes(state.session.playMode) && !state.gameOver) {
        sendRealtime("player_left", {reason: "Rakip sayfadan ayrıldı"});
      }
    });

    initializeCookieConsent();
    renderAccount();
    renderSessionState();
    initializeSupabaseAuth();
    loadDefaultData().then(handleRoomInvite);
