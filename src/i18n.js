/* eslint max-len: ["warn", { "code": 120, "ignoreStrings": true }] */
export const translations = {
  "Wygrana": "You won",
  "Przegrana": "You lost",
  Ja: "Me",
  "Atakujesz": "You’re attacking",
  "Pod ostrzałem": "You’re under attack",
  "statki": "battleship",
  "Zamknij": "Close",
  "Ustawienia": "Settings",
  "Tempo rywala": "Opponent pace",
  "Spokojne": "Relaxed",
  "Zwykłe": "Normal",
  "Szybkie": "Fast",
  "Zasady gry": "How to play",
  "Wybierz rywala i ustaw flotę. Zaczynasz Ty.": "Choose an opponent and arrange your fleet. You go first.",

  "Statki — bitwa na spokojnych wodach": "Battleship — a battle on calm waters",
  "Klasyczna bitwa morska. Wybierz rywala, przygotuj flotę i odkryj swoją zwycięską taktykę.":
    "Classic Battleship. Choose an opponent, prepare your fleet and find your winning strategy.",
  "Wybór przeciwnika": "Choose an opponent",
  "Uczciwa bitwa: każdy rywal zna tylko oddane strzały i rozmiary niezatopionych statków.":
    "A fair battle: each opponent knows only past shots and the sizes of ships still afloat.",
  Rozgrywka: "Battle",
  "Losuj flotę": "Shuffle fleet",
  "Rozpocznij bitwę": "Start battle",
  "Plansza przeciwnika": "Enemy board",
  "Flota przeciwnika": "Enemy fleet",
  "Twoja flota": "Your fleet",
  "Twoja plansza": "Your board",
  "Legenda planszy": "Board legend",
  "<i class=\"legend-ship\"></i>Twój statek":
    "<i class=\"legend-ship\"></i>Your ship",
  "<i class=\"legend-miss\">·</i>Pudło": "<i class=\"legend-miss\">·</i>Miss",
  "<i class=\"legend-hit pen-cross\">×</i>Trafienie": "<i class=\"legend-hit pen-cross\">×</i>Hit",
  "<i class=\"legend-sunk pen-cross\">×</i>Zatopiony": "<i class=\"legend-sunk pen-cross\">×</i>Sunk",
  "<strong>Przygotuj flotę.</strong> Masz 10 statków i 20 masztów. Wybierz statek i wskaż mu nowe pole, a ponownym wyborem obróć go. Możesz też losować ustawienie.":
    "<strong>Prepare your fleet.</strong> You have 10 ships occupying 20 squares. Select a ship and choose a new square for it; select it again to rotate it. You can also shuffle the fleet.",
  "<strong>Wybierz pole rywala.</strong> Trafienie daje kolejny strzał. Pudło przekazuje turę przeciwnikowi.":
    "<strong>Choose an enemy square.</strong> A hit gives you another shot. A miss passes the turn to your opponent.",
  "<strong>Zatop całą flotę.</strong> Statki są proste i nie stykają się. Wodę wokół zatopionego oznaczymy za Ciebie.":
    "<strong>Sink the entire fleet.</strong> Ships are straight and never touch. Water around a sunk ship is marked automatically.",
  Odkrywca: "Explorer",
  "Strzela losowo. Lubi niespodzianki i daje Ci czas na znalezienie własnej taktyki.":
    "Fires at random. Enjoys surprises and gives you time to find your own tactics.",
  Łowca: "Hunter",
  "Szuka losowo, a po trafieniu ostrzeliwuje sąsiednie pola, nie zważając na linię statku.":
    "Searches at random and fires at the squares next to a hit, without following the ship’s line.",
  Strategini: "Strategist",
  "Szuka w szachownicę i dobija trafione statki. Nie pomija też pojedynczych masztów.":
    "Searches in a checkerboard pattern and finishes off damaged ships. Single-square ships are covered too.",
  Nawigatorka: "Navigator",
  "Liczy możliwe położenia pozostałych statków. Celuje tam, gdzie pasuje najwięcej układów.":
    "Counts possible positions of the remaining ships and targets the most likely squares.",
  "Statek {length}-masztowy: {state}": "{length}-square ship: {state}",
  pływa: "afloat",
  zatopiony: "sunk",
  "Zwycięstwo! Morze jest Twoje.": "Victory! The sea is yours.",
  "{name} wygrywa tę bitwę.": "{name} wins this battle.",
  "Twoje strzały: {shots}, celność: {accuracy}%": "Your shots: {shots}, accuracy: {accuracy}%",
  "Twoje strzały: {shots}, zatopione: {sunk}/{total}": "Your shots: {shots}, ships sunk: {sunk}/{total}",
  "Twój strzał w {coordinate}: {result}.": "Your shot at {coordinate}: {result}.",
  "{name} strzela w {coordinate}: {result}.": "{name} fires at {coordinate}: {result}.",
  "Twój ruch.": "Your turn.",
  "Ruch przeciwnika.": "Opponent’s turn.",
  "Zagraj ponownie": "Play again",
  "Nowa gra": "New game",
  nieodkryte: "unexplored",
  pudło: "miss",
  "woda przy zatopionym statku": "water around a sunk ship",
  trafiony: "hit",
  statek: "ship",
  "wybrany statek": "selected ship",
  woda: "water",
  "nowe położenie": "new position",
  "tu się nie zmieści": "doesn’t fit here",
  "Wybierz statek i wskaż nowe pole. Ponowny wybór obraca statek.":
    "Select a ship, then a new square. Select it again to rotate.",
  "Wybrano statek {length}-masztowy. Wskaż nowe pole albo wybierz go ponownie, aby obrócić.":
    "{length}-square ship selected. Choose a new square, or select it again to rotate.",
  "Wybrano statek 1-masztowy. Wskaż nowe pole.": "1-square ship selected. Choose a new square.",
  "Statek przeniesiony: {squares}.": "Ship moved: {squares}.",
  "Statek obrócony: {squares}.": "Ship rotated: {squares}.",
  "Tu się nie zmieści. Statki nie mogą się stykać.": "It doesn’t fit here. Ships can’t touch.",
  "Brak miejsca na obrót. Statki nie mogą się stykać.": "No room to rotate. Ships can’t touch.",
  "Najpierw wybierz statek.": "Select a ship first.",
  "Wybór anulowany.": "Selection cleared.",
  Język: "Language",
};
export const PAGE_TITLE = "Statki — bitwa na spokojnych wodach";
export const PAGE_DESCRIPTION =
  "Klasyczna bitwa morska. Wybierz rywala, przygotuj flotę i odkryj swoją zwycięską taktykę.";
const storageKey = "statki-language";
export function detectLanguage(saved, languages) {
  if (saved === "pl" || saved === "en") return saved;
  for (const language of languages) {
    const code = language.toLowerCase().split(/[-_]/)[0];
    if (code === "pl" || code === "en") return code;
  }
  return "en";
}
function initialLanguage() {
  let saved = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    /* Storage may be blocked. */
  }
  return detectLanguage(
    saved,
    typeof navigator === "undefined"
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language],
  );
}
export let language = initialLanguage();
const listeners = new Set();
export function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setLanguage(value) {
  language = value;
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    /* Switching still works without persistence. */
  }
  updateDocument();
  listeners.forEach((listener) => listener());
}
export function t(source, values = {}) {
  const key = source.replace(/\s+/g, " ").trim();
  const translated = language === "en" ? (translations[key] ?? source) : source;
  return translated.replace(/\{(\w+)\}/g, (match, key) =>
    String(values[key] ?? match),
  );
}
function updateDocument() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  document.title = t(PAGE_TITLE);
  document
    .querySelector("meta[name=\"description\"]")
    ?.setAttribute("content", t(PAGE_DESCRIPTION));
}
updateDocument();
