import test from "node:test";
import assert from "node:assert/strict";
import { Board } from "../src/engine/board.js";
import { Game } from "../src/engine/game.js";
import { Placement } from "../src/placement.js";

function setup() {
  const game = new Game({ schedule: () => 0, cancel: () => {} });
  // A1–A3, a single at C1 and a two-master at J9–J10.
  game.player = new Board([["A1", "A2", "A3"], ["C1"], ["J9", "J10"]]);
  return { game, placement: new Placement(game) };
}

test("choosing a ship and then water moves it, keeping the chosen square under the target", () => {
  const { game, placement } = setup();
  assert.deepEqual(placement.choose(0, 1), { action: "select", length: 3 });
  assert.deepEqual(placement.view().selected, [[0, 0], [0, 1], [0, 2]]);
  placement.pointer = [5, 5];
  assert.deepEqual(placement.view().preview, { parts: [[5, 4], [5, 5], [5, 6]], valid: true });
  assert.deepEqual(placement.choose(5, 5), { action: "move", parts: [[5, 4], [5, 5], [5, 6]] });
  assert.deepEqual(game.player.ships[0], [[5, 4], [5, 5], [5, 6]]);
  assert.equal(placement.selected, null);
});

test("refused positions keep the ship and stay drawn", () => {
  const { game, placement } = setup();
  placement.choose(2, 0);
  // B2 touches A1–A3.
  assert.deepEqual(placement.choose(1, 1), { action: "blocked", parts: [[1, 1]] });
  assert.deepEqual(placement.pointer, [1, 1]);
  assert.deepEqual(placement.view().preview, { parts: [[1, 1]], valid: false });
  assert.deepEqual(game.player.ships[1], [[2, 0]]);
  // A single square cannot turn, so choosing it again puts it down.
  assert.deepEqual(placement.choose(2, 0), { action: "cancel" });
  assert.deepEqual(placement.choose(5, 5), { action: "none" });
});

test("choosing the selected ship again turns it about that square", () => {
  const { game, placement } = setup();
  placement.choose(9, 9);
  // J10 stays the second square, so the ship turns upwards to I10–J10.
  assert.deepEqual(placement.choose(9, 9), { action: "rotate", parts: [[8, 9], [9, 9]] });
  assert.deepEqual(placement.selected, { index: 2, grab: 1 });
  assert.deepEqual(placement.choose(9, 9), { action: "rotate", parts: [[9, 8], [9, 9]] });
  assert.deepEqual(game.player.ships[2], [[9, 8], [9, 9]]);
  // Turning about A1 would reach C1, and no other turn of A1–A3 covers A1.
  placement.choose(0, 0);
  assert.equal(placement.choose(0, 0).action, "stuck");
  assert.deepEqual(game.player.ships[0], [[0, 0], [0, 1], [0, 2]]);
});

test("another ship takes over the selection, and nothing changes after the start", () => {
  const { game, placement } = setup();
  placement.choose(0, 0);
  assert.deepEqual(placement.choose(2, 0), { action: "select", length: 1 });
  placement.pointer = [2, 0];
  assert.deepEqual(placement.view().highlight, []);
  placement.pointer = [0, 2];
  assert.deepEqual(placement.view().highlight, [[0, 0], [0, 1], [0, 2]]);
  assert.deepEqual(placement.cancel(), { action: "cancel" });
  assert.equal(placement.cancel(), null);
  game.start();
  assert.equal(placement.choose(0, 0), null);
});
