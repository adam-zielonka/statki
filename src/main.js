import { t, language, setLanguage, subscribe } from "./i18n.js";
import { cellLabels, staticText } from "./static-translations.js";
import { createBoard } from "./components/board.js";
import { Game } from "./engine/game.js";
import { OPPONENTS } from "./engine/ai.js";
import { FLEET, coordinate } from "./engine/board.js";
import { Placement } from "./placement.js";

// Preferences are a convenience: blocked or invalid storage falls back to the defaults.
const preferences = {
  read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* The choice still applies to this visit. */
    }
  },
};
const paces = [...document.querySelectorAll("[data-delay]")].map((button) => Number(button.dataset.delay));
const savedPace = Number(preferences.read("statki-pace"));
const game = new Game(paces.includes(savedPace) ? { delay: savedPace } : {});
const savedOpponent = preferences.read("statki-opponent");
if (OPPONENTS.some((item) => item.id === savedOpponent)) game.selectOpponent(savedOpponent);
const $ = (id) => document.getElementById(id);
const placement = new Placement(game);
// The latest result of arranging the fleet, translated again on every update.
let placed = null;
const updateEnemy = createBoard($("enemy-board"), {
  onSelect: (row, col) => game.fire(row, col),
});
const updatePlayer = createBoard($("player-board"), {
  onSelect: (row, col) => arrange(placement.choose(row, col)),
  onPoint: (row, col) => {
    placement.pointer = row === null ? null : [row, col];
    if (game.phase === "setup") renderPlayer();
  },
});
for (const opponent of OPPONENTS) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "opponent";
  button.dataset.id = opponent.id;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    game.selectOpponent(opponent.id);
    if (game.strategy === opponent.id) preferences.write("statki-opponent", opponent.id);
  });
  $("opponents").append(button);
}

function fleet(id, board) {
  const counts = [...board.remaining];
  $(id).innerHTML = FLEET.map((length) => {
    const index = counts.indexOf(length),
      alive = index !== -1;
    if (alive) counts.splice(index, 1);
    const label = t("Statek {length}-masztowy: {state}", {
      length,
      state: alive ? t("pływa") : t("zatopiony"),
    });
    return `<span class="mini-ship ${alive ? "" : "lost"}" role="img" aria-label="${label}">
      ${"<i></i>".repeat(length)}</span>`;
  }).join("");
}

const span = (parts) =>
  parts.length > 1 ? `${coordinate(...parts[0])}–${coordinate(...parts.at(-1))}` : coordinate(...parts[0]);

function placementText(result) {
  switch (result?.action) {
    case "select":
      return result.length > 1
        ? t("Wybrano statek {length}-masztowy. Wskaż nowe pole albo wybierz go ponownie, aby obrócić.", result)
        : t("Wybrano statek 1-masztowy. Wskaż nowe pole.");
    case "move":
      return t("Statek przeniesiony: {squares}.", { squares: span(result.parts) });
    case "rotate":
      return t("Statek obrócony: {squares}.", { squares: span(result.parts) });
    case "blocked":
      return t("Tu się nie zmieści. Statki nie mogą się stykać.");
    case "stuck":
      return t("Brak miejsca na obrót. Statki nie mogą się stykać.");
    case "none":
      return t("Najpierw wybierz statek.");
    case "cancel":
      return t("Wybór anulowany.");
    default:
      return "";
  }
}

// Clearing the live region for a frame makes screen readers read the same text again.
function repeatAnnouncement() {
  const region = $("game-announcement"),
    text = region.textContent;
  region.textContent = "";
  requestAnimationFrame(() => {
    if (!region.textContent) region.textContent = text;
  });
}

function arrange(result) {
  if (!result) return;
  const again = placementText(result) === placementText(placed);
  placed = result;
  update();
  if (again) repeatAnnouncement();
}

function resetPlacement() {
  placement.reset();
  placed = null;
}

function renderPlayer() {
  const setup = game.phase === "setup";
  updatePlayer(game.player, {
    active: setup,
    interactive: setup,
    finished: game.phase === "over",
    winner: game.winner === "player",
    reveal: true,
    last: game.history.find((item) => item.actor === "enemy"),
    placement: setup ? placement.view() : undefined,
  });
}

function summary() {
  const shots = game.shots.player,
    accuracy = Math.round((100 * game.enemy.hits) / shots);
  return game.winner === "player"
    ? t("Twoje strzały: {shots}, celność: {accuracy}%", { shots, accuracy })
    : t("Twoje strzały: {shots}, zatopione: {sunk}/{total}", {
      shots,
      sunk: FLEET.length - game.enemy.remaining.length,
      total: FLEET.length,
    });
}

let previousPhase = game.phase;
function update() {
  const opponent = OPPONENTS.find((item) => item.id === game.strategy);
  const setup = game.phase === "setup",
    over = game.phase === "over";
  const yourTurn = game.turn === "player";
  const activeTurn = game.phase === "playing";
  const turnState = yourTurn ? "attacking" : "under-attack";
  const turnLabel = yourTurn ? t("Atakujesz") : t("Pod ostrzałem");
  for (const actor of ["player", "enemy"]) {
    const status = $(`${actor}-status`);
    const target = activeTurn && actor === (yourTurn ? "enemy" : "player");
    status.hidden = !target;
    status.dataset.state = target ? turnState : "idle";
    status.className = `board-status${target ? " turn-mark" : ""}`;
    status.textContent = target ? turnLabel : "";
  }
  const title = $("title");
  const resultCard = $("result-card");
  resultCard.classList.toggle("result-note", over);
  resultCard.classList.toggle("notebook-scrap", over);
  resultCard.dataset.result = over ? game.winner === "player" ? "win" : "loss" : "";
  title.textContent = over ? game.winner === "player" ? t("Wygrana") : t("Przegrana") : t("statki");
  const stats = over ? summary() : "";
  $("result-stats").hidden = !over;
  $("result-stats").textContent = stats;
  const replay = $("replay");
  replay.hidden = !over;
  const latest = game.history[0];
  const turn = yourTurn ? t("Twój ruch.") : t("Ruch przeciwnika.");
  let result = "";
  if (latest) {
    // Name the shooter: the same coordinate exists on both boards.
    const shot = {
      name: opponent.name,
      coordinate: latest.coordinate,
      result: t(cellLabels[latest.sunk ? "sunk" : latest.hit ? "hit" : "miss"]),
    };
    result = latest.actor === "player"
      ? t("Twój strzał w {coordinate}: {result}.", shot)
      : t("{name} strzela w {coordinate}: {result}.", shot);
  }
  const ending = game.winner === "player"
    ? t("Zwycięstwo! Morze jest Twoje.")
    : t("{name} wygrywa tę bitwę.", { name: opponent.name });
  const announcement = setup
    ? placementText(placed) || t("Wybierz rywala i ustaw flotę. Zaczynasz Ty.")
    : over
      ? `${ending} ${stats}.`
      : `${result} ${turn}`;
  if ($("game-announcement").textContent !== announcement) {
    $("game-announcement").textContent = announcement;
  }
  $("start").hidden = !setup;
  $("shuffle").hidden = !setup;
  // Before the battle the legend explains arranging the fleet instead of shot marks.
  document.querySelector(".legend").classList.toggle("arranging", setup);
  const hint = $("placement-hint");
  hint.hidden = !setup;
  hint.textContent = placementText(placed) || t("Wybierz statek i wskaż nowe pole. Ponowny wybór obraca statek.");
  hint.dataset.state = ["blocked", "stuck", "none"].includes(placed?.action) ? "error" : "";
  $("opponent-setup").hidden = !setup;
  // The opponent picker covers the enemy board before the battle.
  $("enemy-board").inert = setup;
  $("selected-opponent-description").textContent = t(opponent.description);
  for (const button of document.querySelectorAll("[data-delay]")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.delay) === game.delay));
  }
  for (const button of $("opponents").children) {
    const opponent = OPPONENTS.find((item) => item.id === button.dataset.id);
    button.innerHTML = `<svg class="selection" viewBox="0 0 24 28" aria-hidden="true">
      <path d="M12 17v9" fill="none" stroke="#596b7d" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M8 5h8l-1 7 3 4.5c-3 2-9 2-12 0L9 12Z" fill="#b34451" stroke="#873943" stroke-width=".8"/>
      <ellipse cx="12" cy="5" rx="5.5" ry="2.5" fill="#d96872" stroke="#873943" stroke-width=".8"/>
      <path d="m9.5 8 .4 3" fill="none" stroke="#fff7" stroke-width="1.3" stroke-linecap="round"/>
    </svg>
    <span class="opponent-name">${opponent.name} <span>${t(opponent.role)}</span></span>
    <span class="opponent-description">${t(opponent.description)}</span>`;

    button.setAttribute(
      "aria-pressed",
      String(button.dataset.id === game.strategy),
    );
    button.disabled = !setup;
  }
  $("enemy-title").textContent = opponent.name;
  $("enemy-title").dataset.opponent = opponent.id;
  updateEnemy(game.enemy, {
    active: activeTurn,
    finished: over,
    winner: game.winner === "enemy",
    interactive: activeTurn && yourTurn,
    reveal: over,
    last: game.history.find((item) => item.actor === "player"),
  });
  renderPlayer();
  fleet("enemy-fleet", game.enemy);
  fleet("player-fleet", game.player);
  if (previousPhase === "playing" && over && !document.querySelector("dialog[open]")) {
    const focused = document.activeElement;
    // Cells are disabled now; keep keyboard focus next to the result instead of losing it.
    if (!focused || focused === document.body || focused.closest(".sea-grid")) replay.focus({ preventScroll: true });
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultCard.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }
  previousPhase = game.phase;
}

for (const name of ["rules", "settings"]) {
  const dialog = $(`${name}-dialog`);
  let announced = "";
  $(`${name}-open`).addEventListener("click", () => {
    announced = $("game-announcement").textContent;
    // The scroll lock hides a classic scrollbar; keep its gutter so the boards do not shift.
    const root = document.documentElement;
    root.style.scrollbarGutter = innerWidth > root.clientWidth ? "stable" : "";
    dialog.showModal();
  });
  // A modal makes the live region inert, so repeat a state that changed behind it.
  dialog.addEventListener("close", () => {
    document.documentElement.style.scrollbarGutter = "";
    if ($("game-announcement").textContent !== announced) repeatAnnouncement();
  });
  dialog.querySelector("[data-close-dialog]").addEventListener("click", () => dialog.close());
  const outside = (event) => {
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
  };
  let pressedBackdrop = false;
  dialog.addEventListener("pointerdown", (event) => {
    pressedBackdrop = event.target === dialog && outside(event);
  });
  dialog.addEventListener("click", (event) => {
    if (pressedBackdrop && event.target === dialog && outside(event)) dialog.close();
    pressedBackdrop = false;
  });
}

$("start").addEventListener("click", () => {
  resetPlacement();
  game.start();
  $("enemy-board").querySelector(".cell[tabindex=\"0\"]")?.focus();
});
for (const button of document.querySelectorAll("[data-delay]")) {
  button.addEventListener("click", () => {
    const delay = Number(button.dataset.delay);
    game.setDelay(delay);
    if (game.delay === delay) preferences.write("statki-pace", String(delay));
  });
}
$("shuffle").addEventListener("click", () => {
  resetPlacement();
  game.shuffleFleet();
});
$("player-board").addEventListener("keydown", (event) => {
  if (event.key === "Escape") arrange(placement.cancel());
});
for (const button of [$("new-game"), $("replay")]) {
  button.addEventListener("click", () => {
    resetPlacement();
    game.newGame();
    $("settings-dialog").close();
    $("start").focus();
  });
}
game.listeners.add(update);
update();

function translatePage() {
  for (const [selector, source] of Object.entries(staticText)) {
    document.querySelector(selector).innerHTML = t(source);
  }
  for (const element of document.querySelectorAll("[aria-label]")) {
    element.dataset.labelSource ??= element.getAttribute("aria-label");
    if (
      !element.classList.contains("cell") &&
      !element.classList.contains("mini-ship")
    )
      element.setAttribute("aria-label", t(element.dataset.labelSource));
  }
  for (const button of document.querySelectorAll("[data-language]")) {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  }
  update();
}
for (const button of document.querySelectorAll("[data-language]")) {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
}
subscribe(translatePage);
translatePage();
