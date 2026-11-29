import { generateShips, getXY } from "../utils.js";

export const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
export const coordinate = (row, col) =>
  `${String.fromCharCode(65 + row)}${col + 1}`;

const inside = ([row, col]) => row >= 0 && row < 10 && col >= 0 && col < 10;

// The squares of a straight ship that starts at [row, col]; vertical ships grow downwards.
export function shipParts(length, [row, col], vertical) {
  return Array.from({ length }, (_, i) => (vertical ? [row + i, col] : [row, col + i]));
}

const isVertical = (ship) => ship.length > 1 && ship[0][1] === ship[1][1];

// Where a ship lands when its square number `grab` is dropped on [row, col], kept on the board.
export function movedParts(ship, grab, [row, col]) {
  const vertical = isVertical(ship),
    { length } = ship;
  const clamp = (value) => Math.max(0, Math.min(10 - length, value));
  return shipParts(length, vertical ? [clamp(row - grab), col] : [row, clamp(col - grab)], vertical);
}

// Positions of the ship turned by 90° that still cover [row, col], turning about that square first.
export function rotatedParts(ship, [row, col]) {
  const { length } = ship;
  if (length < 2) return [];
  const vertical = !isVertical(ship),
    grab = ship.findIndex(([r, c]) => r === row && c === col);
  return Array.from({ length }, (_, i) => i)
    .sort((a, b) => Math.abs(a - grab) - Math.abs(b - grab))
    .map((i) => shipParts(length, vertical ? [row - i, col] : [row, col - i], vertical))
    .filter((parts) => parts.every(inside));
}

// Consecutive squares along one row or one column.
function straight(parts) {
  const [[row, col]] = parts,
    vertical = isVertical(parts);
  return parts.every(([r, c], i) => (vertical ? r === row + i && c === col : r === row && c === col + i));
}

export class Board {
  // Ships are lists of squares, either "B3" labels or [row, col] pairs.
  constructor(ships = generateShips()) {
    this.ships = ships.map((ship) =>
      ship.map((part) => (typeof part === "string" ? getXY(part) : [part[0], part[1]])),
    );
    this.cells = Array.from({ length: 10 }, () =>
      Array.from({ length: 10 }, () => ({
        ship: false,
        state: "unknown",
      })),
    );
    for (const ship of this.ships) {
      for (const [row, col] of ship) this.cells[row][col].ship = true;
    }
  }

  // Whether ship `index` may stand on `parts`: on the board, straight, clear of other ships and their diagonals.
  canPlace(index, parts) {
    return parts.length === this.ships[index]?.length && straight(parts) &&
      parts.every(([row, col]) => inside([row, col]) && this.ships.every((ship, other) =>
        other === index || ship.every(([r, c]) => Math.abs(r - row) > 1 || Math.abs(c - col) > 1)));
  }

  // Only for the arrangement before any shot is fired.
  moveShip(index, parts) {
    if (!this.canPlace(index, parts)) return false;
    for (const [row, col] of this.ships[index]) this.cells[row][col].ship = false;
    this.ships[index] = parts.map(([row, col]) => [row, col]);
    for (const [row, col] of parts) this.cells[row][col].ship = true;
    return true;
  }

  isSunk(ship) {
    return ship.every(([row, col]) =>
      ["hit", "sunk"].includes(this.cells[row][col].state),
    );
  }

  get remaining() {
    return this.ships
      .filter((ship) => !this.isSunk(ship))
      .map((ship) => ship.length);
  }

  get hits() {
    return this.cells
      .flat()
      .filter((cell) => ["hit", "sunk"].includes(cell.state)).length;
  }

  // Expose revealed information only; never pass hidden ships or cell references to an AI.
  knowledge() {
    return {
      cells: this.cells.map((row) => row.map((cell) => cell.state)),
      remaining: this.remaining,
    };
  }

  shoot(row, col) {
    const cell = this.cells[row]?.[col];
    if (!cell || cell.state !== "unknown") return null;
    cell.state = cell.ship ? "hit" : "miss";
    let sunk = 0;
    if (cell.ship) {
      const ship = this.ships.find((parts) =>
        parts.some(([r, c]) => r === row && c === col),
      );
      if (this.isSunk(ship)) {
        sunk = ship.length;
        for (const [r, c] of ship) {
          this.cells[r][c].state = "sunk";
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const neighbor = this.cells[r + dr]?.[c + dc];
              if (neighbor && !neighbor.ship && neighbor.state === "unknown")
                neighbor.state = "blocked";
            }
          }
        }
      }
    }
    return { hit: cell.ship, sunk, won: this.remaining.length === 0, row, col };
  }
}
