import { movedParts, rotatedParts } from "./engine/board.js";

const at = (row, col) => ([r, c]) => r === row && c === col;

// Arranging the player's fleet before the battle: choose a ship, then the square it should move to.
// Choosing the selected ship again turns it about the chosen square.
export class Placement {
  constructor(game) {
    this.game = game;
    this.reset();
  }

  reset() {
    // The chosen ship and which of its squares was picked, so a move keeps that square under the target.
    this.selected = null;
    // The square under the pointer or keyboard focus, where a preview is drawn.
    this.pointer = null;
  }

  get board() {
    return this.game.player;
  }

  shipAt(row, col) {
    return this.board.ships.findIndex((ship) => ship.some(at(row, col)));
  }

  // What choosing [row, col] would do with the selected ship, or null when it selects or does nothing.
  plan(row, col) {
    if (!this.selected) return null;
    const { index, grab } = this.selected,
      ship = this.board.ships[index],
      target = this.shipAt(row, col);
    if (target === index) {
      const options = rotatedParts(ship, [row, col]);
      if (!options.length) return null;
      const parts = options.find((option) => this.board.canPlace(index, option));
      return { action: "rotate", parts: parts ?? options[0], valid: !!parts };
    }
    if (target !== -1) return null;
    const parts = movedParts(ship, grab, [row, col]);
    return { action: "move", parts, valid: this.board.canPlace(index, parts) };
  }

  choose(row, col) {
    if (this.game.phase !== "setup") return null;
    const plan = this.plan(row, col);
    if (plan?.valid) {
      this.game.placeShip(this.selected.index, plan.parts);
      if (plan.action === "move") this.selected = null;
      else this.selected.grab = plan.parts.findIndex(at(row, col));
      return { action: plan.action, parts: plan.parts };
    }
    if (plan) {
      // Keep the rejected position drawn, also on touch screens without hover.
      this.pointer = [row, col];
      return { action: plan.action === "move" ? "blocked" : "stuck", parts: plan.parts };
    }
    const target = this.shipAt(row, col);
    if (target === -1) return { action: "none" };
    // A single square cannot turn, so choosing it again puts it down.
    if (this.selected?.index === target) return this.cancel();
    const ship = this.board.ships[target];
    this.selected = { index: target, grab: ship.findIndex(at(row, col)) };
    return { action: "select", length: ship.length };
  }

  cancel() {
    if (!this.selected) return null;
    this.selected = null;
    return { action: "cancel" };
  }

  // Squares to mark on the board: the chosen ship, the previewed position and a ship under the pointer.
  view() {
    const plan = this.pointer && this.plan(...this.pointer);
    const pointed = this.pointer && !plan ? this.shipAt(...this.pointer) : -1;
    return {
      selected: this.selected ? this.board.ships[this.selected.index] : [],
      preview: plan ? { parts: plan.parts, valid: plan.valid } : null,
      highlight: pointed !== -1 && pointed !== this.selected?.index ? this.board.ships[pointed] : [],
    };
  }
}
