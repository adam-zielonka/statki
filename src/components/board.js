import { t } from "../i18n.js";
import { coordinate } from "../engine/board.js";
import { cellLabels } from "../static-translations.js";
import { createBattleEffects } from "./battle-effects.js";
import crossUrl from "/pen-cross.svg?url";

const cross = document.createElement("template");
cross.innerHTML = [
  "<svg viewBox=\"0 0 40 40\" aria-hidden=\"true\" focusable=\"false\">",
  `<use href="${crossUrl}#down-right"></use>`,
  `<use href="${crossUrl}#down-left"></use>`,
  "</svg>",
].join("");

const steps = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

// onSelect(row, col) makes the cells buttons; onPoint(row, col) or onPoint(null) follows the pointer and focus.
export function createBoard(element, { onSelect, onPoint } = {}) {
  const corner = document.createElement("span");
  corner.className = "axis";
  corner.setAttribute("aria-hidden", "true");
  element.append(corner);
  for (let col = 1; col <= 10; col++) {
    const axis = document.createElement("span");
    axis.className = "axis";
    axis.textContent = col;
    axis.setAttribute("aria-hidden", "true");
    element.append(axis);
  }
  const buttons = [];
  // A target board is a single Tab stop; arrows move between its cells.
  let current = 0,
    renderedBoard = null;
  const setCurrent = (index) => {
    if (!onSelect || index === current) return;
    buttons[current].tabIndex = -1;
    buttons[index].tabIndex = 0;
    current = index;
  };
  for (let row = 0; row < 10; row++) {
    const axis = document.createElement("span");
    axis.className = "axis";
    axis.textContent = String.fromCharCode(65 + row);
    axis.setAttribute("aria-hidden", "true");
    element.append(axis);
    for (let col = 0; col < 10; col++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cell";
      button.dataset.row = row;
      button.dataset.col = col;
      button.dataset.markVariant = (row * 7 + col) % 3;
      const mark = document.createElement("span");
      mark.className = "cell-mark";
      mark.setAttribute("aria-hidden", "true");
      button.append(mark);
      button.addEventListener("click", () => onSelect?.(row, col));
      button.addEventListener("focus", () => {
        setCurrent(row * 10 + col);
        // A tap focuses the button too; only keyboard focus stands in for the pointer.
        if (button.matches(":focus-visible")) onPoint?.(row, col);
      });
      button.addEventListener("pointerenter", () => onPoint?.(row, col));
      button.addEventListener("keydown", (event) => {
        const step = steps[event.key];
        if (!step) return;
        event.preventDefault();
        const [r, c] = [row + step[0], col + step[1]];
        // Fired cells stay reachable, so their results can be read back.
        if (r >= 0 && r < 10 && c >= 0 && c < 10) buttons[r * 10 + c].focus();
      });
      buttons.push(button);
      element.append(button);
    }
  }
  element.addEventListener("pointerleave", () => onPoint?.(null));
  element.addEventListener("focusout", (event) => {
    if (!element.contains(event.relatedTarget)) onPoint?.(null);
  });
  const updateEffects = createBattleEffects(element);
  const squares = (parts = []) => new Set(parts.map(([row, col]) => row * 10 + col));
  return (board, options = {}) => {
    const { active = false, interactive = false, reveal = false, last, finished = false, winner = false } = options;
    const { selected, preview, highlight } = options.placement ?? {};
    const chosen = squares(selected),
      hovered = squares(highlight),
      previewed = squares(preview?.parts);
    if (board !== renderedBoard) {
      setCurrent(0);
      renderedBoard = board;
    }
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const cell = board.cells[row][col],
          button = buttons[row * 10 + col];
        const visibleShip = reveal && cell.ship && cell.state === "unknown";
        const isLast = last?.row === row && last?.col === col;
        const index = row * 10 + col;
        button.className = `cell ${cell.state}${visibleShip ? " ship" : ""}${isLast ? " last-shot" : ""}`;
        if (chosen.has(index)) button.classList.add("selected-ship");
        if (hovered.has(index)) button.classList.add("ship-hover");
        if (previewed.has(index)) {
          button.classList.add("placement-preview");
          button.classList.toggle("placement-invalid", !preview.valid);
        }
        // Join the visible ship outline, as if drawn with a pen on graph paper.
        // An unfinished enemy ship must not reveal its shape through the DOM.
        const outlined = (r, c) => {
          const neighbor = board.cells[r]?.[c];
          return neighbor?.ship && (reveal || neighbor.state === "sunk");
        };
        if (outlined(row, col)) {
          button.classList.add("ship-outline");
          for (const [edge, dr, dc] of [
            ["top", -1, 0], ["right", 0, 1], ["bottom", 1, 0], ["left", 0, -1],
          ]) {
            // At the perimeter, the board's frame already supplies this edge.
            if (board.cells[row + dr]?.[col + dc] && !outlined(row + dr, col + dc))
              button.classList.add(`edge-${edge}`);
          }
        }
        const marked = cell.state === "hit" || cell.state === "sunk";
        const mark = button.firstElementChild;
        mark.className = `cell-mark${marked ? " pen-cross" : ""}`;
        if (marked) {
          if (!mark.firstElementChild) {
            mark.replaceChildren("×", cross.content.cloneNode(true));
          }
        } else {
          mark.textContent = ["miss", "blocked"].includes(cell.state) ? "·" : "";
        }
        const available = interactive && cell.state === "unknown";
        if (onSelect && active) {
          // Native disabling would drop focus to the page after every shot.
          button.disabled = false;
          button.tabIndex = index === current ? 0 : -1;
        } else button.disabled = !available;
        if (onSelect) button.setAttribute("aria-disabled", String(!available));
        let name = t(cellLabels[cell.state]);
        if (visibleShip) name = chosen.has(index) ? t("wybrany statek") : t("statek");
        // While arranging the fleet, free squares are water and a preview says whether the ship fits.
        else if (options.placement && cell.state === "unknown") name = t("woda");
        if (previewed.has(index)) name += `, ${preview.valid ? t("nowe położenie") : t("tu się nie zmieści")}`;
        button.setAttribute("aria-label", `${coordinate(row, col)}: ${name}`);
      }
    }
    updateEffects(board, { finished, winner });
  };
}
