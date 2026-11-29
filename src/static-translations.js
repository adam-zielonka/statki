/* eslint max-len: ["warn", { "code": 120, "ignoreStrings": true }] */
// Static, trusted HTML fragments; never populate this catalogue from user input.
export const staticText = {
  "#settings-title": "Ustawienia",
  "#settings-button-label": "Ustawienia",
  "#rules-button-label": "Zasady gry",
  "#pace-label": "Tempo rywala",
  "#language-label": "Język",
  "#new-game-label": "Nowa gra",
  "#pace-slow-label": "Spokojne",
  "#pace-normal-label": "Zwykłe",
  "#pace-fast-label": "Szybkie",
  ".fair-play":
    "Uczciwa bitwa: każdy rywal zna tylko oddane strzały i rozmiary niezatopionych statków.",
  "#shuffle-label": "Losuj flotę",
  "#start-label": "Rozpocznij bitwę",
  "#replay-label": "Zagraj ponownie",
  "#player-title": "Ja",
  ".legend > span:nth-child(1)": "<i class=\"legend-ship\"></i>Twój statek",
  ".legend > span:nth-child(2)": "<i class=\"legend-miss\">·</i>Pudło",
  ".legend > span:nth-child(3)": "<i class=\"legend-hit pen-cross\">×</i>Trafienie",
  ".legend > span:nth-child(4)": "<i class=\"legend-sunk pen-cross\">×</i>Zatopiony",
  "#rules-title": "Zasady gry",
  ".rules li:nth-child(1)":
    "<strong>Przygotuj flotę.</strong> Masz 10 statków i 20 masztów. Wybierz statek i wskaż mu nowe pole, a ponownym wyborem obróć go. Możesz też losować ustawienie.",
  ".rules li:nth-child(2)":
    "<strong>Wybierz pole rywala.</strong> Trafienie daje kolejny strzał. Pudło przekazuje turę przeciwnikowi.",
  ".rules li:nth-child(3)":
    "<strong>Zatop całą flotę.</strong> Statki są proste i nie stykają się. Wodę wokół zatopionego oznaczymy za Ciebie.",
};

// Accessible names of board cells, keyed by cell state.
export const cellLabels = {
  unknown: "nieodkryte",
  miss: "pudło",
  blocked: "woda przy zatopionym statku",
  hit: "trafiony",
  sunk: "zatopiony",
};
