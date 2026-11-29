import { test, expect } from "@playwright/test";
import { generateShips } from "../src/utils.js";
import { Board, coordinate, movedParts, rotatedParts } from "../src/engine/board.js";

// Fleet fixtures for prepare()'s seed: the player's fleet is generated first, then the enemy's.
function seededFleets() {
  const original = Math.random;
  let seed = 117;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  try {
    return [generateShips(), generateShips()];
  } finally {
    Math.random = original;
  }
}
const enemyFleet = () => seededFleets()[1].flat();

const openCell = "#enemy-board .cell[aria-disabled=\"false\"]";

// Keep the browser's native clock: replacing it masks Window timer receiver errors.
async function prepare(page) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    let seed = 117;
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
  });
  await page.goto("./");
  await expect(page.locator("#opponent-setup")).toBeVisible();
  return errors;
}

async function passTurn(page, restart = false) {
  // Restart within the same task to cancel the pending native timer before it fires.
  return page.evaluate(([shouldRestart, selector]) => {
    for (let shot = 0; shot < 21; shot++) {
      if (document.getElementById("player-status").dataset.state === "under-attack") {
        const labels = [...document.querySelectorAll(".board-status")].map(label => ({
          text: label.textContent, hidden: label.hidden,
        }));
        if (shouldRestart) {
          document.getElementById("settings-open").click();
          document.getElementById("new-game").click();
          document.getElementById("start").click();
        }
        return labels;
      }
      document.querySelector(selector).click();
    }
    throw new Error("Could not pass the turn to the opponent");
  }, [restart, openCell]);
}

for (const id of ["random", "hunter", "parity", "sonar"]) {
  test(`${id} fires with native browser timers`, async ({ page }) => {
    const errors = await prepare(page);
    await expect(page.locator(".board-status:visible")).toHaveCount(0);
    await page.locator(`.opponent[data-id="${id}"]`).click();
    await page.locator("#start").click();
    await expect(page.locator("#enemy-status")).toHaveText("Atakujesz");
    await expect(page.locator("#player-status")).toBeHidden();
    const labels = await passTurn(page);
    expect(labels).toEqual([{ text: "", hidden: true }, { text: "Pod ostrzałem", hidden: false }]);
    await expect(page.locator("#player-board .last-shot")).toHaveCount(1);
    // Exercise native clearTimeout while a bot may have another shot pending.
    await page.locator("#settings-open").click();
    await page.locator("#new-game").click();
    await expect(page.locator("#opponent-setup")).toBeVisible();
    await expect(page.locator(".board-status:visible")).toHaveCount(0);
    await expect(page.locator("#player-board .miss, #player-board .hit, #player-board .sunk")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("opening rules and settings keeps the opponent moving", async ({ page }) => {
  const errors = await prepare(page);
  await page.locator("#start").click();
  await passTurn(page);
  await page.evaluate(() => {
    const region = document.getElementById("game-announcement");
    window.spoken = [];
    new MutationObserver(() => window.spoken.push(region.textContent))
      .observe(region, { childList: true, characterData: true, subtree: true });
  });
  await page.locator("#rules-open").click();
  await expect(page.locator("#rules-dialog")).toBeVisible();
  await expect(page.locator("#player-board .last-shot")).toHaveCount(1);
  await expect(page.locator("#enemy-status")).toHaveAttribute("data-state", "attacking", { timeout: 15000 });
  const missed = await page.locator("#game-announcement").textContent();
  expect(missed).toMatch(/^Hugo strzela w [A-J]\d+: pudło\. Twój ruch\.$/);
  await page.keyboard.press("Escape");
  // The live region was inert behind the modal, so the current state is spoken again.
  await expect.poll(() => page.evaluate(() => window.spoken.slice(-2))).toEqual(["", missed]);
  await page.locator("#settings-open").click();
  await expect(page.locator("#settings-dialog")).toBeVisible();
  await expect(page.locator(openCell)).not.toHaveCount(0);
  expect(errors).toEqual([]);
});

test("keyboard focus stays on the enemy board through shots and turns", async ({ page }) => {
  const errors = await prepare(page);
  await page.locator("#settings-open").click();
  await page.locator("[data-delay=\"250\"]").click();
  await page.locator(".settings .dialog-close").click();
  await page.locator("#start").focus();
  await page.keyboard.press("Enter");
  const focused = () => page.evaluate(() => {
    const cell = document.activeElement.closest("#enemy-board .cell");
    return cell ? cell.getAttribute("aria-label") : document.activeElement.id || document.activeElement.tagName;
  });
  const announcement = page.locator("#game-announcement");
  expect(await focused()).toBe("A1: nieodkryte");
  await expect(page.locator("#enemy-board .cell[tabindex=\"0\"]")).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  expect(await focused()).toBe("B2: nieodkryte");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(await focused()).toBe("B1: nieodkryte");

  // A hit keeps the turn, and the arrows keep working from the fired cell.
  const [hit] = enemyFleet();
  await page.locator("#enemy-board").getByRole("button", { name: `${hit}: nieodkryte`, exact: true }).focus();
  await page.keyboard.press("Enter");
  expect(await focused()).toBe(`${hit}: trafiony`);
  await expect(announcement).toHaveText(`Twój strzał w ${hit}: trafiony. Twój ruch.`);
  await page.keyboard.press("ArrowRight");
  expect(await focused()).not.toBe(`${hit}: trafiony`);
  await page.keyboard.press("ArrowLeft");
  expect(await focused()).toBe(`${hit}: trafiony`);

  // A miss passes the turn; focus waits on the board until the turn comes back.
  const water = await page.locator(openCell).evaluateAll((cells, fleet) => cells
    .map(cell => cell.getAttribute("aria-label").split(":")[0])
    .find(name => !fleet.includes(name)), enemyFleet());
  await page.locator("#enemy-board").getByRole("button", { name: `${water}: nieodkryte`, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(openCell)).toHaveCount(0);
  expect(await focused()).toBe(`${water}: pudło`);
  await expect(page.locator("#enemy-status")).toHaveAttribute("data-state", "attacking", { timeout: 15000 });
  await expect(announcement).toHaveText(/^Hugo strzela w [A-J]\d+: pudło\. Twój ruch\.$/);
  expect(await focused()).toBe(`${water}: pudło`);
  await page.keyboard.press("ArrowUp");
  expect(await focused()).toMatch(/^[A-J]\d+: /);

  // The board is a single Tab stop.
  await page.keyboard.press("Shift+Tab");
  expect(await focused()).toBe("settings-open");
  await page.keyboard.press("Tab");
  expect(await focused()).toMatch(/^[A-J]\d+: /);
  expect(errors).toEqual([]);
});

test("a new game cancels a native timer before the first enemy shot", async ({ page }) => {
  const errors = await prepare(page);
  await page.locator("#start").click();
  await passTurn(page, true);
  await page.waitForTimeout(900);
  await expect(page.locator("#enemy-status")).toHaveText("Atakujesz");
  await expect(page.locator("#player-board .miss, #player-board .hit, #player-board .sunk")).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const outcome of ["win", "loss"]) {
  test(`${outcome} replaces the logo with a notebook result and resets on a rematch`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await prepare(page);
    const boardPositions = () => page.locator(".sea-grid").evaluateAll(boards =>
      boards.map(board => board.getBoundingClientRect().top + scrollY));
    const initialPositions = await boardPositions();
    await expect(page.locator(".battle-effects")).toHaveCount(0);
    await page.locator(".opponent[data-id=\"sonar\"]").click();
    await page.locator("#settings-open").click();
    await page.locator("[data-delay=\"250\"]").click();
    await page.locator(".settings .dialog-close").click();
    await page.locator("#start").click();
    const targets = enemyFleet();
    if (outcome === "win") {
      // One miss first, so the reported accuracy is not a trivial 100%.
      const water = await page.locator(openCell).evaluateAll((cells, fleet) => cells
        .map(cell => cell.getAttribute("aria-label").split(":")[0])
        .find(name => !fleet.includes(name)), targets);
      await page.locator("#enemy-board").getByRole("button", { name: `${water}: nieodkryte`, exact: true }).click();
    }
    for (let shot = 0; shot < 100; shot++) {
      await page.waitForFunction(selector => document.querySelector(`${selector}, #result-card.result-note`), openCell);
      if (await page.locator("#result-card.result-note").count()) break;
      await expect(page.locator("#enemy-status")).toHaveText("Atakujesz");
      const target = outcome === "win"
        ? page.locator("#enemy-board").getByRole("button", { name: `${targets[shot]}: nieodkryte`, exact: true })
        : page.locator(openCell).first();
      await target.click();
      if (shot === 0) await expect(page.locator(".battle-effects")).toHaveCount(0);
    }
    await expect(page.locator(".result-note #title")).toHaveText(outcome === "win" ? "Wygrana" : "Przegrana");
    // The scripted win misses once; the loss reports how much of the enemy fleet went down.
    const stats = page.locator("#result-stats");
    await expect(stats).toHaveText(outcome === "win"
      ? "Twoje strzały: 21, celność: 95%"
      : /^Twoje strzały: \d+, zatopione: \d\/10$/);
    await expect(page.locator("#game-announcement")).toContainText(await stats.textContent());
    // Disabled cells cannot keep focus; the rematch button next to the result takes it.
    await expect(page.locator("#replay")).toBeFocused();
    // Side by side, the score must stay clear of the centred result card.
    for (const size of [{ width: 960, height: 600 }, { width: 1180, height: 820 }, { width: 1536, height: 864 }]) {
      await page.setViewportSize(size);
      expect(await stats.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].every(line => [0.05, 0.5, 0.95].every(x =>
          node.contains(document.elementFromPoint(line.left + x * line.width, line.top + line.height / 2))));
      }), `score covered at ${size.width}px`).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("#result-card")).toHaveAttribute("data-result", outcome);
    expect(await boardPositions()).toEqual(initialPositions);
    await expect(page.locator(".board-status:visible")).toHaveCount(0);
    await expect(page.locator(".winner-mark")).toHaveCount(0);
    const winner = outcome === "win" ? "player" : "enemy";
    await expect(page.locator(".battle-effects")).toHaveCount(2);
    for (const actor of ["player", "enemy"]) {
      const grid = page.locator(`#${actor}-board`);
      const lost = await page.locator(`#${actor}-fleet .lost`).count();
      const alive = await page.locator(`#${actor}-fleet .mini-ship:not(.lost)`).count();
      await expect(grid.locator(".ship-fire")).toHaveCount(lost);
      await expect(grid.locator(".fire-plume")).toHaveCount(await grid.locator(".sunk").count());
      await expect(grid.locator(".ship-firework")).toHaveCount(actor === winner ? alive : 0);
      await expect(grid.locator(".battle-effects")).toHaveAttribute("aria-hidden", "true");
    }
    const flame = await page.locator(".drawn-flame").first().elementHandle();
    expect(await flame.evaluate(node => node.getAnimations().some(a => a.playState === "running"))).toBe(true);
    expect(await page.locator(".firework-burst").first().evaluate(node =>
      node.getAnimations().some(a => a.playState === "running"))).toBe(true);
    // The effects come to rest after a few seconds instead of keeping a phone busy.
    expect(await page.locator(".battle-effects").evaluateAll(layers => layers.every(layer =>
      layer.getAnimations({ subtree: true }).every(a => {
        const timing = a.effect.getComputedTiming();
        return timing.endTime <= 12000 && timing.fill === "forwards";
      })))).toBe(true);
    const replayBox = await page.locator("#replay").boundingBox();
    const cardBox = await page.locator("#result-card").boundingBox();
    await expect(page.locator("#result-card #replay")).toBeVisible();
    expect(replayBox.x).toBeGreaterThan(cardBox.x);
    expect(replayBox.x + replayBox.width).toBeLessThan(cardBox.x + cardBox.width);
    expect(replayBox.y + replayBox.height).toBeLessThan(cardBox.y + cardBox.height);
    const frameEdges = await page.locator(".ship-outline").evaluateAll(cells => {
      const coverage = new Set(), duplicates = [];
      for (const cell of cells) {
        const boundaries = [
          ["top", cell.dataset.row === "0"], ["right", cell.dataset.col === "9"],
          ["bottom", cell.dataset.row === "9"], ["left", cell.dataset.col === "0"],
        ];
        for (const [edge, touchesFrame] of boundaries) {
          if (!touchesFrame) continue;
          coverage.add(edge);
          if (cell.classList.contains(`edge-${edge}`)) duplicates.push(`${edge}: ${cell.getAttribute("aria-label")}`);
        }
      }
      return { coverage: [...coverage].sort(), duplicates };
    });
    expect(frameEdges.coverage).toEqual(["bottom", "left", "right", "top"]);
    expect(frameEdges.duplicates).toEqual([]);
    await expect(page.locator(".ship-outline.edge-left:not([data-col='0'])").first()).toBeVisible();
    const mask = await page.locator("#result-card").evaluate(card => getComputedStyle(card, "::before").maskImage);
    expect(mask).toContain("notebook-scrap.svg");
    expect(await page.locator(".masthead button:visible").evaluateAll(nodes => nodes.map(node => node.id)))
      .toEqual(["rules-open", "replay", "settings-open"]);
    await page.locator("#settings-open").click();
    await page.locator("[data-language=\"en\"]").click();
    await expect(page.locator(".result-note #title")).toHaveText(outcome === "win" ? "You won" : "You lost");
    await expect(stats).toHaveText(/^Your shots: \d+, /);
    expect(await flame.evaluate(node => node.isConnected)).toBe(true);
    expect(await boardPositions()).toEqual(initialPositions);
    await expect(page.locator("#player-title")).toHaveText("Me");
    await page.locator("[data-language=\"pl\"]").click();
    await page.keyboard.press("Escape");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.locator(".battle-effects").evaluateAll(layers =>
      layers.every(layer => layer.getAnimations({ subtree: true }).length === 0))).toBe(true);
    expect(await page.locator(".firework-burst").first().evaluate(node => getComputedStyle(node).opacity)).toBe("1");
    expect(await page.locator(".firework-burst").evaluateAll(bursts => bursts.every(burst => {
      const frame = burst.closest("svg").getBoundingClientRect(), box = burst.getBoundingClientRect();
      return box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom;
    }))).toBe(true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator("#replay").click();
    await expect(page.locator("#title")).toHaveText("statki");
    await expect(page.locator("#result-card")).not.toHaveClass(/result-note/);
    await expect(stats).toBeHidden();
    await expect(page.locator("#opponent-setup")).toBeVisible();
    await expect(page.locator(".battle-effects")).toHaveCount(0);
    await expect(page.locator(".board-status:visible")).toHaveCount(0);
    await page.locator("#start").click();
    await expect(page.locator("#enemy-status")).toHaveText("Atakujesz");
    expect(errors).toEqual([]);
  });
}

test("a fresh hit draws two strokes once and respects reduced motion", async ({ page }) => {
  await prepare(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#start").click();
  const targets = enemyFleet();
  const shoot = index => page.locator("#enemy-board").getByRole("button", {
    name: `${targets[index]}: nieodkryte`, exact: true,
  }).evaluate(cell => {
    cell.click();
    return cell.getAnimations({ subtree: true }).map(animation => {
      const { delay, duration } = animation.effect.getTiming();
      return { delay, duration, offsets: animation.effect.getKeyframes().map(frame => frame.strokeDashoffset) };
    }).sort((a, b) => a.delay - b.delay);
  });
  const strokes = await shoot(0);
  expect(strokes).toHaveLength(2);
  expect(strokes[0].delay).toBe(0);
  for (const stroke of strokes) expect(stroke.offsets.map(parseFloat)).toEqual([1.05, 0]);
  expect(strokes[1].delay).toBeGreaterThan(strokes[0].duration);
  expect(strokes[1].delay + strokes[1].duration).toBeLessThan(400);
  const first = page.locator("#enemy-board .pen-cross").first();
  await expect.poll(() => first.evaluate(mark => mark.getAnimations({ subtree: true }).length)).toBe(0);
  const pathLengths = await first.locator("use").evaluateAll(strokes => strokes.map(stroke => stroke.getBBox().width));
  expect(pathLengths.every(width => width > 25)).toBe(true);
  const original = await first.elementHandle();
  expect(await shoot(1)).toHaveLength(2);
  expect(await original.evaluate(mark => mark.getAnimations({ subtree: true }).length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await shoot(2)).toHaveLength(0);
  await expect(page.locator("#enemy-board .pen-cross")).toHaveCount(3);
});

for (const mobile of [false, true]) {
  test(`hit and sunk stay distinct on both boards (${mobile ? "touch" : "keyboard"})`, async ({ browser }) => {
    test.setTimeout(120000);
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "pl-PL",
    });
    const page = await context.newPage();
    const errors = await prepare(page);
    await page.locator(".opponent[data-id=\"random\"]").click();
    // The fast pace keeps native timers and only shortens the wait for each enemy turn.
    await page.locator("#settings-open").click();
    await page.locator("[data-delay=\"250\"]").click();
    await page.locator(".settings .dialog-close").click();
    await page.evaluate(() => {
      const boards = [...document.querySelectorAll(".sea-grid")];
      let previous = boards.map(board =>
        [...board.querySelectorAll(".cell")].map(cell => cell.classList.contains("hit")));
      window.readabilityTransitions = [false, false];
      new MutationObserver(() => {
        boards.forEach((board, index) => {
          const cells = [...board.querySelectorAll(".cell")];
          cells.forEach((cell, square) => {
            if (previous[index][square] && cell.classList.contains("sunk") && cell.textContent === "×") {
              window.readabilityTransitions[index] = true;
            }
          });
          previous[index] = cells.map(cell => cell.classList.contains("hit"));
        });
      }).observe(document.querySelector(".boards"), { attributes: true, childList: true, subtree: true });
    });
    await page.locator("#start").click();
    const snapshot = () => page.locator(".sea-grid").evaluateAll(boards => boards.map(board =>
      [...board.querySelectorAll(".cell")].map(cell => ({
        hit: cell.classList.contains("hit"),
        sunk: cell.classList.contains("sunk"),
        mark: cell.textContent,
      })),
    ));
    for (let shot = 0; shot < 64; shot++) {
      const target = page.locator(openCell).first();
      if (mobile) await target.tap();
      else {
        await target.focus();
        await page.keyboard.press(shot % 2 ? "Space" : "Enter");
      }
      await page.waitForFunction(() =>
        document.querySelector("#enemy-status[data-state=attacking], #result-card.result-note"));
      const current = await snapshot();
      current.forEach(board => board.forEach(cell => {
        if (cell.sunk) expect(cell.mark).toBe("×");
        if (cell.hit) expect(cell.mark).toBe("×");
      }));
      await expect(page.locator("#enemy-board .ship")).toHaveCount(0);
      // Paper outlines may reveal only fully sunk enemy ships, never their
      // hidden extensions after a partial hit.
      const hiddenOutlines = page.locator("#enemy-board .unknown.ship-outline, #enemy-board .hit.ship-outline");
      await expect(hiddenOutlines).toHaveCount(0);
      const sunkCount = await page.locator("#enemy-board .sunk").count();
      await expect(page.locator("#enemy-board .sunk.ship-outline")).toHaveCount(sunkCount);
      await expect(page.locator("#enemy-board .unknown").filter({ hasText: /[×·]/ })).toHaveCount(0);
      if (shot === 14) {
        const squares = await page.locator(".sea-grid .cell").evaluateAll(cells =>
          cells.map(cell => {
            const rect = cell.getBoundingClientRect();
            return { width: rect.width, height: rect.height };
          }));
        // Pen marks must not stretch rows or leave gaps in the paper grid.
        squares.forEach(({ width, height }) => expect(Math.abs(width - height)).toBeLessThan(1));
        for (const board of ["player", "enemy"]) {
          await expect(page.locator(`#${board}-board .hit`).first()).toHaveText("×");
          await expect(page.locator(`#${board}-board .sunk`).first()).toHaveText("×");
          await expect(page.locator(`#${board}-board .miss`).first()).toHaveText("·");
          const ink = await page.locator(`#${board}-board .sunk`).first().evaluate(cell => ({
            fill: getComputedStyle(cell).backgroundImage,
            strokes: cell.querySelectorAll(".pen-cross svg use").length,
          }));
          expect(ink.fill).toBe("none");
          expect(ink.strokes).toBe(2);
        }
      }
      if (shot >= 14 && await page.evaluate(() => window.readabilityTransitions.every(Boolean))) break;
    }
    expect(await page.evaluate(() => window.readabilityTransitions)).toEqual([true, true]);
    await page.locator("#settings-open").click();
    const cells = await snapshot();
    await page.locator(".settings").getByRole("button", { name: "English", exact: true }).click();
    expect(await snapshot()).toEqual(cells);
    await expect(page.locator(".legend-hit")).toHaveText("×");
    await expect(page.locator(".legend-sunk")).toHaveText("×");
    await expect(page.locator(".legend-sunk").locator("..")).toHaveText("×Sunk");
    await page.locator(".settings").getByRole("button", { name: "Polski", exact: true }).click();
    await expect(page.locator(".legend-sunk").locator("..")).toHaveText("×Zatopiony");
    expect(await snapshot()).toEqual(cells);
    expect(errors).toEqual([]);
    await context.close();
  });
}

test("ships move and turn before the battle with a pointer and the keyboard", async ({ page }) => {
  const errors = await prepare(page);
  const [fleet] = seededFleets();
  const model = new Board(fleet);
  const board = page.locator("#player-board");
  const cell = ([row, col]) => board.getByRole("button", { name: new RegExp(`^${coordinate(row, col)}: `) });
  const ships = () => board.locator(".cell.ship").evaluateAll(cells =>
    cells.map(item => item.getAttribute("aria-label").split(":")[0]).sort());
  const names = (parts) => parts.map(([row, col]) => coordinate(row, col));
  const range = (parts) => names(parts).length > 1 ? `${names(parts)[0]}–${names(parts).at(-1)}` : names(parts)[0];
  const announcement = page.locator("#game-announcement"),
    hint = page.locator("#placement-hint");
  const water = [...Array(100).keys()].map(i => [Math.floor(i / 10), i % 10])
    .filter(([row, col]) => !model.cells[row][col].ship);
  await expect(hint).toHaveText("Wybierz statek i wskaż nowe pole. Ponowny wybór obraca statek.");
  await expect(board.locator(".cell[tabindex=\"0\"]")).toHaveCount(1);
  await expect(page.locator(".legend > span:visible")).toHaveCount(2);

  // Choose the four-master by its second square; a move keeps that square under the pointer.
  const four = model.ships[0];
  await cell(four[1]).click();
  await expect(announcement).toHaveText(
    "Wybrano statek 4-masztowy. Wskaż nowe pole albo wybierz go ponownie, aby obrócić.");
  await expect(board.locator(".selected-ship")).toHaveCount(4);
  await expect(cell(four[0])).toHaveAccessibleName(`${coordinate(...four[0])}: wybrany statek`);
  // The pointer still rests on the chosen square, where the name tells whether a turn fits.
  await expect(cell(four[1])).toHaveAccessibleName(
    new RegExp(`^${coordinate(...four[1])}: wybrany statek, (nowe położenie|tu się nie zmieści)$`));
  const target = water.find(square => model.canPlace(0, movedParts(four, 1, square)));
  const moved = movedParts(four, 1, target);
  await cell(target).hover();
  await expect(board.locator(".placement-preview:not(.placement-invalid)")).toHaveCount(4);
  await cell(target).click();
  model.moveShip(0, moved);
  await expect(announcement).toHaveText(`Statek przeniesiony: ${range(moved)}.`);
  await expect(board.locator(".selected-ship")).toHaveCount(0);
  expect(await ships()).toEqual(model.ships.flatMap(names).sort());

  // A position touching another ship is drawn in red and refused.
  const single = model.ships.findIndex(ship => ship.length === 1);
  const blocked = water.find(square => !model.cells[square[0]][square[1]].ship &&
    !model.canPlace(single, [square]));
  await cell(model.ships[single][0]).click();
  await cell(blocked).click();
  await expect(announcement).toHaveText("Tu się nie zmieści. Statki nie mogą się stykać.");
  await expect(hint).toHaveAttribute("data-state", "error");
  await expect(board.locator(".placement-invalid")).toHaveCount(1);
  expect(await ships()).toEqual(model.ships.flatMap(names).sort());
  await page.keyboard.press("Escape");
  await expect(announcement).toHaveText("Wybór anulowany.");
  await expect(board.locator(".selected-ship")).toHaveCount(0);

  // Choosing the selected ship again turns it.
  const turning = model.ships.findIndex(ship => ship.length > 1 && rotatedParts(ship, ship[0])
    .some(parts => model.canPlace(model.ships.indexOf(ship), parts)));
  const pivot = model.ships[turning][0];
  const turned = rotatedParts(model.ships[turning], pivot).find(parts => model.canPlace(turning, parts));
  await cell(pivot).click();
  await cell(pivot).click();
  model.moveShip(turning, turned);
  await expect(announcement).toHaveText(`Statek obrócony: ${range(turned)}.`);
  expect(await ships()).toEqual(model.ships.flatMap(names).sort());

  // The keyboard picks up a single square and carries it with the arrows.
  await page.keyboard.press("Escape");
  const free = water.filter(([row, col]) => !model.cells[row][col].ship)
    .find(square => model.canPlace(single, [square]));
  await cell(model.ships[single][0]).focus();
  await page.keyboard.press("Enter");
  await expect(announcement).toHaveText("Wybrano statek 1-masztowy. Wskaż nowe pole.");
  const [fromRow, fromCol] = model.ships[single][0];
  for (let step = fromRow; step !== free[0]; step += Math.sign(free[0] - fromRow)) {
    await page.keyboard.press(free[0] > fromRow ? "ArrowDown" : "ArrowUp");
  }
  for (let step = fromCol; step !== free[1]; step += Math.sign(free[1] - fromCol)) {
    await page.keyboard.press(free[1] > fromCol ? "ArrowRight" : "ArrowLeft");
  }
  await expect(cell(free)).toBeFocused();
  await expect(cell(free)).toHaveAccessibleName(`${coordinate(...free)}: woda, nowe położenie`);
  await page.keyboard.press("Enter");
  model.moveShip(single, [free]);
  await expect(announcement).toHaveText(`Statek przeniesiony: ${coordinate(...free)}.`);
  await expect(cell(free)).toBeFocused();
  expect(await ships()).toEqual(model.ships.flatMap(names).sort());

  // The battle keeps the arranged fleet and locks it.
  await page.locator("#start").click();
  await expect(board.locator(".cell:enabled")).toHaveCount(0);
  await expect(hint).toBeHidden();
  await expect(page.locator(".legend > span:visible")).toHaveCount(4);
  expect(await ships()).toEqual(model.ships.flatMap(names).sort());
  expect(errors).toEqual([]);
});

test("a refused position stays marked after a tap", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "pl-PL",
  });
  const page = await context.newPage();
  const errors = await prepare(page);
  const model = new Board(seededFleets()[0]);
  const board = page.locator("#player-board");
  const cell = ([row, col]) => board.getByRole("button", { name: new RegExp(`^${coordinate(row, col)}: `) });
  const single = model.ships.findIndex(ship => ship.length === 1);
  const blocked = [...Array(100).keys()].map(i => [Math.floor(i / 10), i % 10])
    .find(([row, col]) => !model.cells[row][col].ship && !model.canPlace(single, [[row, col]]));
  // A tap selects without drawing a preview: there is no hover to ask for one.
  const long = model.ships[0];
  await cell(long[0]).tap();
  await expect(board.locator(".selected-ship")).toHaveCount(long.length);
  await expect(board.locator(".placement-preview")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await cell(model.ships[single][0]).tap();
  await expect(board.locator(".selected-ship")).toHaveCount(1);
  await cell(blocked).tap();
  await expect(page.locator("#placement-hint")).toHaveText("Tu się nie zmieści. Statki nie mogą się stykać.");
  await expect(board.locator(".placement-invalid")).toHaveCount(1);
  const free = [...Array(100).keys()].map(i => [Math.floor(i / 10), i % 10])
    .find(square => String(square) !== String(model.ships[single][0]) && model.canPlace(single, [square]));
  await cell(free).tap();
  await expect(page.locator("#placement-hint")).toHaveText(`Statek przeniesiony: ${coordinate(...free)}.`);
  await expect(board.locator(".ship-hover, .placement-preview")).toHaveCount(0);
  await cell(free).tap();
  await page.locator("#shuffle").tap();
  await expect(board.locator(".selected-ship, .placement-preview")).toHaveCount(0);
  await expect(page.locator("#placement-hint")).toHaveText(
    "Wybierz statek i wskaż nowe pole. Ponowny wybór obraca statek.");
  expect(errors).toEqual([]);
  await context.close();
});
