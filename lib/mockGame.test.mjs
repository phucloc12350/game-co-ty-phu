import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStepPath,
  calculatePlayerSellPrice,
  calculateSystemSellPrice,
  calculateTakeoverPrice,
  calculateTileRent,
  CHANCE_DECK,
  CHEST_DECK,
  createFreshGameState,
  createWaitingRoomState,
  evaluateOwnedTileLanding,
  generateRoomCode,
  getActiveWinner,
  getMonopolyTileIds,
  getNextTurnIndex,
  getRemainingTurnSeconds,
  getTileGridPosition,
  GO_SALARY,
  hasExtraTurn,
  INITIAL_GAME_STATE,
  isDoubleDice,
  joinOrUpdateWaitingRoom,
  leaveActiveGame,
  leaveWaitingRoom,
  MOCK_BOARD,
  MOCK_PLAYERS,
  nextTurnDeadline,
  PAWN_COLORS,
  resolveFailedJailRoll,
  resolveMove,
  shuffleDeck,
  STARTING_MONEY,
  startWaitingRoom,
  TURN_DURATION_SECONDS,
} from "./mockGame.ts";

test("board has 40 tiles mapped to unique 11x11 perimeter coordinates", () => {
  assert.equal(MOCK_BOARD.length, 40);
  const seen = new Set();

  for (let i = 0; i < 40; i++) {
    assert.equal(MOCK_BOARD[i].id, i);
    const { row, col } = getTileGridPosition(i);
    assert.ok(row >= 1 && row <= 11, `row out of range for tile ${i}`);
    assert.ok(col >= 1 && col <= 11, `col out of range for tile ${i}`);
    const onPerimeter = row === 1 || row === 11 || col === 1 || col === 11;
    assert.ok(onPerimeter, `tile ${i} is inside center arena (${row}, ${col})`);

    const key = `${row},${col}`;
    assert.ok(!seen.has(key), `duplicate grid cell ${key} for tile ${i}`);
    seen.add(key);
  }
  assert.equal(seen.size, 40);
  assert.throws(() => getTileGridPosition(-1), RangeError);
  assert.throws(() => getTileGridPosition(40), RangeError);
});

test("mock state has 5 players with valid positions and owners", () => {
  assert.equal(MOCK_PLAYERS.length, 5);
  const playerIds = new Set(MOCK_PLAYERS.map((p) => p.id));
  for (const player of MOCK_PLAYERS) {
    assert.ok(player.position >= 0 && player.position < 40);
    assert.ok(player.avatar, `missing avatar for ${player.name}`);
  }
  for (const tile of MOCK_BOARD) {
    if (tile.ownerId) {
      assert.ok(playerIds.has(tile.ownerId), `unknown owner ${tile.ownerId}`);
    }
    if (tile.type === "PROPERTY") {
      assert.ok(tile.landmark, `missing landmark icon for ${tile.name}`);
    }
  }
});

test("buildStepPath wraps cleanly around tile 39 -> 0", () => {
  assert.deepEqual(buildStepPath(38, 4), [39, 0, 1, 2]);
  assert.deepEqual(buildStepPath(0, 0), []);
});

test("resolveMove awards GO_SALARY when passing or landing on tile 0", () => {
  const passed = resolveMove(37, 5);
  assert.equal(passed.finalPos, 2);
  assert.equal(passed.passedGo, true);
  assert.equal(passed.salaryEarned, GO_SALARY);

  const landedOnGo = resolveMove(35, 5);
  assert.equal(landedOnGo.finalPos, 0);
  assert.equal(landedOnGo.passedGo, true);
  assert.equal(landedOnGo.salaryEarned, GO_SALARY);

  const normal = resolveMove(10, 6);
  assert.equal(normal.finalPos, 16);
  assert.equal(normal.passedGo, false);
  assert.equal(normal.salaryEarned, 0);
});

test("getNextTurnIndex rotates clockwise and skips bankrupt players", () => {
  // In MOCK_PLAYERS, index 4 (Khánh Linh) is bankrupt
  assert.equal(getNextTurnIndex(MOCK_PLAYERS, 0), 1);
  assert.equal(getNextTurnIndex(MOCK_PLAYERS, 2), 3);
  assert.equal(getNextTurnIndex(MOCK_PLAYERS, 3), 0);
});

test("full color set applies 1.5x rent multiplier and highlights tiles", () => {
  // Quốc Bảo (p-2) owns full brown set: tiles 1 (2 houses, base $30) & 3 (1 house, base $20)
  const monopolyIds = getMonopolyTileIds(MOCK_BOARD);
  assert.equal(monopolyIds.has(1), true);
  assert.equal(monopolyIds.has(3), true);
  assert.equal(monopolyIds.has(21), false); // red set missing tile 24

  const brownRent = calculateTileRent(MOCK_BOARD, MOCK_BOARD[1]);
  assert.equal(brownRent.isMonopolySet, true);
  assert.equal(brownRent.baseRent, 30);
  assert.equal(brownRent.rent, 45); // 30 * 1.5

  // Complete the 3-tile red set (21, 23, 24) for p-1
  const completedRedBoard = MOCK_BOARD.map((t) =>
    t.id === 24 ? { ...t, ownerId: "p-1", houses: 0 } : t,
  );
  const redIds = getMonopolyTileIds(completedRedBoard);
  assert.equal(redIds.has(21), true);
  assert.equal(redIds.has(23), true);
  assert.equal(redIds.has(24), true);
  const redRent = calculateTileRent(completedRedBoard, completedRedBoard[21]);
  assert.equal(redRent.rent, Math.round(700 * 1.5));
});

test("evaluateOwnedTileLanding enforces owner-present, takeover, hotel, and railroad rules", () => {
  const ownerP2 = MOCK_PLAYERS[1]; // position 14 (tile 14, Cần Thơ)

  // Case 1: owner standing on tile 14 -> free rent, no takeover
  const case1 = evaluateOwnedTileLanding(
    MOCK_BOARD,
    MOCK_BOARD[14],
    "p-1",
    ownerP2,
  );
  assert.equal(case1.ownerPresent, true);
  assert.equal(case1.rent, 0);
  assert.equal(case1.canTakeover, false);

  // Case 2a: owner absent on non-hotel property (tile 1, 2 houses, full brown set) -> rent x1.5 + takeover allowed
  const case2a = evaluateOwnedTileLanding(
    MOCK_BOARD,
    MOCK_BOARD[1],
    "p-1",
    ownerP2,
  );
  assert.equal(case2a.ownerPresent, false);
  assert.equal(case2a.rent, 45);
  assert.equal(case2a.canTakeover, true);
  assert.equal(case2a.takeoverPrice, calculateTakeoverPrice(MOCK_BOARD[1]));
  assert.equal(case2a.takeoverPrice, Math.round((60 + 2 * 50) * 1.5));

  // Case 2b: owner absent on hotel (tile 29, houses === 5) -> rent charged, NO takeover
  const case2b = evaluateOwnedTileLanding(
    MOCK_BOARD,
    MOCK_BOARD[29],
    "p-1",
    ownerP2,
  );
  assert.equal(case2b.rent, 1200);
  assert.equal(case2b.canTakeover, false);

  // Case 2c: Railroad (tile 15 owned by p-2) -> rent charged, NO takeover
  const case2c = evaluateOwnedTileLanding(
    MOCK_BOARD,
    MOCK_BOARD[15],
    "p-1",
    ownerP2,
  );
  assert.equal(case2c.rent, 25);
  assert.equal(case2c.canTakeover, false);

  // Case 2d: Utility (tile 12 owned by p-4) -> rent charged, NO takeover
  const case2d = evaluateOwnedTileLanding(
    MOCK_BOARD,
    MOCK_BOARD[12],
    "p-1",
    MOCK_PLAYERS[3],
  );
  assert.equal(case2d.rent, 50);
  assert.equal(case2d.canTakeover, false);
});

test("dice bonus turn triggers on doubles or 1-6 pair, while jail requires doubles", () => {
  assert.equal(hasExtraTurn(3, 3), true);
  assert.equal(hasExtraTurn(1, 6), true);
  assert.equal(hasExtraTurn(6, 1), true);
  assert.equal(hasExtraTurn(2, 5), false);

  assert.equal(isDoubleDice(4, 4), true);
  assert.equal(isDoubleDice(1, 6), false);
});

test("sell prices, winner detection, and host game reset work cleanly", () => {
  // Tile 1: price 60, 2 houses * 50 => invested 160
  assert.equal(calculateSystemSellPrice(MOCK_BOARD[1]), Math.round(160 * 0.7));
  assert.equal(calculatePlayerSellPrice(MOCK_BOARD[1]), Math.round(160 * 0.85));

  assert.equal(getActiveWinner(MOCK_PLAYERS), null);
  const oneLeft = MOCK_PLAYERS.map((p, i) => ({ ...p, isBankrupt: i !== 1 }));
  assert.equal(getActiveWinner(oneLeft)?.id, "p-2");

  const fresh = createFreshGameState(INITIAL_GAME_STATE);
  assert.equal(fresh.status, "PLAYING");
  assert.equal(fresh.currentTurnIndex, 0);
  assert.ok(fresh.players.every((p) => p.money === STARTING_MONEY && p.position === 0 && !p.inJail && !p.isBankrupt));
  assert.ok(fresh.board.every((t) => t.ownerId === undefined));
});

test("shuffleDeck preserves all cards and turn duration is 20s", () => {
  assert.equal(TURN_DURATION_SECONDS, 20);
  const shuffledChance = shuffleDeck(CHANCE_DECK);
  const shuffledChest = shuffleDeck(CHEST_DECK);
  assert.equal(shuffledChance.length, CHANCE_DECK.length);
  assert.equal(shuffledChest.length, CHEST_DECK.length);
  assert.deepEqual(
    shuffledChance.map((c) => c.title).sort(),
    CHANCE_DECK.map((c) => c.title).sort(),
  );
  assert.notEqual(shuffledChance, CHANCE_DECK);
});

test("resolveFailedJailRoll releases player after 3rd failed jail turn", () => {
  assert.deepEqual(resolveFailedJailRoll(0), {
    jailTurns: 1,
    releasedForNextTurn: false,
  });
  assert.deepEqual(resolveFailedJailRoll(1), {
    jailTurns: 2,
    releasedForNextTurn: false,
  });
  assert.deepEqual(resolveFailedJailRoll(2), {
    jailTurns: 0,
    releasedForNextTurn: true,
  });
});

test("waiting room lifecycle enforces unique colors, max 5 players, host start, and host promotion", () => {
  const code = generateRoomCode();
  assert.equal(code.length, 6);

  const host = {
    id: "u-1",
    name: "An",
    color: PAWN_COLORS[0].hex,
    colorName: PAWN_COLORS[0].name,
    avatar: PAWN_COLORS[0].avatar,
  };
  let room = createWaitingRoomState(code, host);
  assert.equal(room.status, "WAITING");
  assert.equal(room.players.length, 1);

  // Cannot start with only 1 player
  assert.deepEqual(startWaitingRoom(room, "u-1"), {
    ok: false,
    reason: "NOT_ENOUGH_PLAYERS",
  });

  // Duplicate color rejected for another player
  const dup = joinOrUpdateWaitingRoom(room, { ...host, id: "u-2", name: "Bình" });
  assert.deepEqual(dup, { ok: false, reason: "COLOR_TAKEN" });

  // Second player joins with free color
  const joined = joinOrUpdateWaitingRoom(room, {
    id: "u-2",
    name: "Bình",
    color: PAWN_COLORS[1].hex,
    colorName: PAWN_COLORS[1].name,
    avatar: PAWN_COLORS[1].avatar,
  });
  assert.equal(joined.ok, true);
  if (!joined.ok) throw new Error("expected join ok");
  room = joined.state;
  assert.equal(room.players.length, 2);

  // Non-host cannot start
  assert.deepEqual(startWaitingRoom(room, "u-2"), {
    ok: false,
    reason: "NOT_HOST",
  });

  // Host leaves -> next player promoted to host
  const afterLeave = leaveWaitingRoom(room, "u-1");
  assert.equal(afterLeave.hostId, "u-2");
  assert.equal(afterLeave.players.length, 1);

  // Fill to 5 players and reject 6th
  for (let i = 2; i < 5; i++) {
    const res = joinOrUpdateWaitingRoom(room, {
      id: `u-${i + 1}`,
      name: `P${i + 1}`,
      color: PAWN_COLORS[i].hex,
      colorName: PAWN_COLORS[i].name,
      avatar: PAWN_COLORS[i].avatar,
    });
    assert.equal(res.ok, true);
    if (res.ok) room = res.state;
  }
  assert.equal(room.players.length, 5);
  assert.deepEqual(
    joinOrUpdateWaitingRoom(room, {
      id: "u-6",
      name: "Khách",
      color: "#000000",
      colorName: "Đen",
      avatar: "cat",
    }),
    { ok: false, reason: "FULL" },
  );

  // Host starts -> PLAYING
  const started = startWaitingRoom(room, "u-1");
  assert.equal(started.ok, true);
  if (started.ok) {
    assert.equal(started.state.status, "PLAYING");
    assert.deepEqual(
      joinOrUpdateWaitingRoom(started.state, {
        id: "u-7",
        name: "Muộn",
        color: "#111111",
        colorName: "Đen",
        avatar: "cat",
      }),
      { ok: false, reason: "NOT_WAITING" },
    );
  }
});

test("getRemainingTurnSeconds derives clamped countdown from shared deadline", () => {
  const base = 1_700_000_000_000;
  const deadline = nextTurnDeadline(base);
  assert.equal(getRemainingTurnSeconds(deadline, base), TURN_DURATION_SECONDS);
  assert.equal(getRemainingTurnSeconds(deadline, base + 6_200), 14);
  assert.equal(getRemainingTurnSeconds(deadline, base + 25_000), 0);
  // Clamps slight clock skew so timer never exceeds TURN_DURATION_SECONDS
  assert.equal(
    getRemainingTurnSeconds(deadline, base - 5_000),
    TURN_DURATION_SECONDS,
  );
});

test("leaveActiveGame sells leaving player's assets to system, rotates turn, promotes host, and crowns winner", () => {
  const now = 1_700_000_100_000;
  const baseState = {
    ...INITIAL_GAME_STATE,
    status: "PLAYING",
    hostId: "p-1",
    currentTurnIndex: 0,
    turnDeadlineAt: now + 10_000,
    players: INITIAL_GAME_STATE.players.slice(0, 3).map((p) => ({
      ...p,
      isBankrupt: false,
    })),
    board: INITIAL_GAME_STATE.board.map((t) => {
      if (t.id === 1) return { ...t, ownerId: "p-1", houses: 2 };
      if (t.id === 5) return { ...t, ownerId: "p-1" };
      if (t.id === 3) return { ...t, ownerId: "p-2", houses: 1 };
      return { ...t, ownerId: undefined, houses: t.type === "PROPERTY" ? 0 : undefined };
    }),
  };

  // Active host (p-1) leaves while p-2 & p-3 remain -> p-1's assets return to system, host -> p-2, turn -> p-2
  const afterP1 = leaveActiveGame(baseState, "p-1", now);
  assert.equal(afterP1.status, "PLAYING");
  assert.equal(afterP1.hostId, "p-2");
  assert.equal(afterP1.currentTurnIndex, 1);
  assert.equal(afterP1.turnDeadlineAt, nextTurnDeadline(now));
  assert.equal(afterP1.players[0].isBankrupt, true);
  assert.equal(afterP1.players[0].hasLeft, true);
  assert.equal(afterP1.players[0].money, 0);
  assert.equal(afterP1.board[1].ownerId, undefined);
  assert.equal(afterP1.board[1].houses, 0);
  assert.equal(afterP1.board[5].ownerId, undefined);
  // Other player's property remains untouched
  assert.equal(afterP1.board[3].ownerId, "p-2");

  // Non-active player (p-3) leaves -> only p-2 remains -> FINISHED with p-2 as winner
  const afterP3 = leaveActiveGame(afterP1, "p-3", now + 2_000);
  assert.equal(afterP3.status, "FINISHED");
  assert.equal(afterP3.currentTurnIndex, 1);
  assert.equal(getActiveWinner(afterP3.players)?.id, "p-2");

  // Reset drops players who left
  const fresh = createFreshGameState(afterP1, now + 5_000);
  assert.deepEqual(
    fresh.players.map((p) => p.id),
    ["p-2", "p-3"],
  );
  assert.equal(fresh.hostId, "p-2");
});
