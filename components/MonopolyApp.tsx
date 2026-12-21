"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  calculatePlayerSellPrice,
  calculateSystemSellPrice,
  CHANCE_DECK,
  CHEST_DECK,
  createFreshGameState,
  evaluateOwnedTileLanding,
  formatMoney,
  getActiveWinner,
  getNextTurnIndex,
  getRemainingTurnSeconds,
  hasExtraTurn,
  hasFullColorSet,
  INITIAL_GAME_STATE,
  isDoubleDice,
  JAIL_TILE_ID,
  MAX_JAIL_TURNS,
  nextTurnDeadline,
  resolveFailedJailRoll,
  resolveMove,
  rollDicePair,
  shuffleDeck,
  TURN_DURATION_SECONDS,
  type BoardTile,
  type CardModalData,
  type GameState,
  type Player,
  type TurnNotice,
} from "@/lib/mockGame";
import { GameBoard, type ArrivalAction } from "./GameBoard";
import { GameModals, type ActiveModal } from "./GameModals";
import {
  ArrowRightIcon,
  CoinsIcon,
  DiceIcon,
  EyeIcon,
  HomeIcon,
  MenuIcon,
  ResetIcon,
  UsersIcon,
  XIcon,
} from "./Icons";
import { PlayerSeatCard, SpectatorBanner } from "./PlayerSidebar";

export interface MonopolyAppProps {
  mode?: "demo" | "online";
  externalState?: GameState;
  localPlayerId?: string;
  onSyncState?: (nextState: GameState) => Promise<void> | void;
  onLeaveToHome?: () => void;
  onLeaveActiveGame?: () => Promise<void> | void;
}

function getTileAction(
  board: BoardTile[],
  players: Player[],
  tile: BoardTile,
  mover: Player,
): ArrivalAction | null {
  // Chance & Chest cards auto-flip and open on landing; no manual open button needed
  if (tile.type === "CHANCE" || tile.type === "CHEST") return null;

  if (tile.ownerId && tile.ownerId !== mover.id) {
    const owner = players.find((p) => p.id === tile.ownerId);
    const evalResult = evaluateOwnedTileLanding(board, tile, mover.id, owner);
    if (evalResult.canTakeover) {
      return {
        label: `Mua lại ${tile.shortName} (${formatMoney(evalResult.takeoverPrice)})`,
        tile,
      };
    }
    return null;
  }

  if (tile.type === "PROPERTY") {
    if (tile.ownerId === mover.id) {
      return (tile.houses ?? 0) < 5
        ? { label: `Xây nhà ${tile.shortName}`, tile }
        : null;
    }
    return {
      label: `Mua ${tile.shortName} (${formatMoney(tile.price ?? 0)})`,
      tile,
    };
  }

  if (tile.price && !tile.ownerId) {
    return { label: `Mua ${tile.shortName} (${formatMoney(tile.price)})`, tile };
  }
  return null;
}

function nowTimeLabel(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function MonopolyApp({
  mode = "demo",
  externalState,
  localPlayerId: propLocalPlayerId,
  onSyncState,
  onLeaveToHome,
  onLeaveActiveGame,
}: MonopolyAppProps = {}) {
  const isOnline = mode === "online";
  const [navOpen, setNavOpen] = useState(false);
  const [demoSpectator, setDemoSpectator] = useState(false);
  const [gameState, setGameState] = useState<GameState>(
    externalState ?? INITIAL_GAME_STATE,
  );
  const [isRolling, setIsRolling] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [awaitingAction, setAwaitingAction] = useState(false);
  const [bonusTurnPending, setBonusTurnPending] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leavingGame, setLeavingGame] = useState(false);
  const [turnTimeLeft, setTurnTimeLeft] = useState(TURN_DURATION_SECONDS);
  const [chanceDeck, setChanceDeck] = useState<CardModalData[]>(CHANCE_DECK);
  const [chestDeck, setChestDeck] = useState<CardModalData[]>(CHEST_DECK);
  const [chanceIndex, setChanceIndex] = useState(0);
  const [chestIndex, setChestIndex] = useState(0);
  const [isShufflingDecks, setIsShufflingDecks] = useState(false);
  const [shuffleKey, setShuffleKey] = useState(0);
  const [flippedDeck, setFlippedDeck] = useState<"CHANCE" | "CHEST" | null>(null);
  const [revealedCard, setRevealedCard] = useState<CardModalData | null>(null);
  const [trailTileIds, setTrailTileIds] = useState<number[]>([]);
  const [landedTileId, setLandedTileId] = useState<number | null>(
    (externalState ?? INITIAL_GAME_STATE).players[0]?.position ?? 0,
  );
  const [lastRentPaid, setLastRentPaid] = useState<number | undefined>(undefined);
  const [stepKey, setStepKey] = useState(0);
  const [arrivalAction, setArrivalAction] = useState<ArrivalAction | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const timersRef = useRef<number[]>([]);
  const shuffleTimerRef = useRef<number | null>(null);
  const timedOutEpochRef = useRef<number>(-1);
  const gameStateRef = useRef<GameState>(gameState);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  function clearMoveTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  const triggerShuffleDecks = useCallback(() => {
    if (shuffleTimerRef.current !== null) {
      window.clearTimeout(shuffleTimerRef.current);
    }
    setChanceDeck(shuffleDeck(CHANCE_DECK));
    setChestDeck(shuffleDeck(CHEST_DECK));
    setChanceIndex(0);
    setChestIndex(0);
    setFlippedDeck(null);
    setRevealedCard(null);
    setIsShufflingDecks(true);
    setShuffleKey((k) => k + 1);
    shuffleTimerRef.current = window.setTimeout(() => {
      setIsShufflingDecks(false);
      shuffleTimerRef.current = null;
    }, 760);
  }, []);

  // Sync authoritative Realtime updates from Supabase in online mode
  useEffect(() => {
    if (!isOnline || !externalState || isRolling || isMoving) return;
    const prevState = gameStateRef.current;
    const turnChanged =
      prevState.currentTurnIndex !== externalState.currentTurnIndex;
    const movedPlayer = externalState.players.find(
      (p, i) => prevState.players[i] && prevState.players[i].position !== p.position,
    );
    const resetDetected =
      externalState.logs[0]?.id !== prevState.logs[0]?.id &&
      externalState.logs[0]?.id?.startsWith("reset-");

    const id = window.setTimeout(() => {
      gameStateRef.current = externalState;
      setGameState(externalState);
      setTurnTimeLeft(getRemainingTurnSeconds(externalState.turnDeadlineAt));
      if (movedPlayer) {
        setLandedTileId(movedPlayer.position);
        setStepKey((k) => k + 1);
      }
      if (turnChanged || resetDetected) {
        setAwaitingAction(false);
        setBonusTurnPending(false);
        setArrivalAction(null);
      }
      if (resetDetected) {
        setActiveModal(null);
        setLandedTileId(0);
        triggerShuffleDecks();
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [isOnline, externalState, isRolling, isMoving, triggerShuffleDecks]);

  function commitGameState(updater: (prev: GameState) => GameState) {
    const prev = gameStateRef.current;
    const next = updater(prev);
    if (next === prev) return;
    gameStateRef.current = next;
    setGameState(next);
    if (isOnline && onSyncState) {
      void onSyncState(next);
    }
  }

  useEffect(() => {
    return () => {
      clearMoveTimers();
      if (shuffleTimerRef.current !== null) {
        window.clearTimeout(shuffleTimerRef.current);
      }
    };
  }, []);

  // Close left navigation drawer on Escape
  useEffect(() => {
    if (!navOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setNavOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  // Shuffle decks automatically on initial entry into the game screen
  useEffect(() => {
    const id = window.setTimeout(() => {
      triggerShuffleDecks();
      if (!gameStateRef.current.turnDeadlineAt) {
        const deadline = nextTurnDeadline();
        const seeded = { ...gameStateRef.current, turnDeadlineAt: deadline };
        gameStateRef.current = seeded;
        setGameState(seeded);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
      } else {
        setTurnTimeLeft(
          getRemainingTurnSeconds(gameStateRef.current.turnDeadlineAt),
        );
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [triggerShuffleDecks]);

  const localPlayerId = isOnline
    ? (propLocalPlayerId ?? "")
    : gameState.hostId;
  const localPlayer = gameState.players.find((p) => p.id === localPlayerId);
  const isMember = !isOnline || Boolean(localPlayer && !localPlayer.hasLeft);
  const isSpectator = isOnline ? !isMember : demoSpectator;
  const isHost =
    isMember && localPlayerId !== "" && localPlayerId === gameState.hostId;
  const activePlayer =
    gameState.players[gameState.currentTurnIndex] ?? gameState.players[0];
  const canControlTurn =
    !isSpectator && (!isOnline || activePlayer.id === localPlayerId);
  const turnEpoch = gameState.turnDeadlineAt ?? 0;
  const turnNotice = gameState.turnNotice ?? null;
  const nextTurnIndex = getNextTurnIndex(
    gameState.players,
    gameState.currentTurnIndex,
  );
  const nextPlayer = gameState.players[nextTurnIndex] ?? activePlayer;
  const winner = getActiveWinner(gameState.players);

  const defaultBuyTile =
    gameState.board.find((t) => t.id === 24) ?? gameState.board[6];
  const defaultBuildTile =
    gameState.board.find((t) => t.id === 21) ?? gameState.board[1];

  function schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }

  function clearPendingTurnUi() {
    setAwaitingAction(false);
    setArrivalAction(null);
    setLastRentPaid(undefined);
    setTrailTileIds([]);
    setBonusTurnPending(false);
  }

  function buildTurnAdvanceFields(
    prev: GameState,
    keepTurn: boolean,
    fallbackNotice?: TurnNotice | null,
  ): Pick<GameState, "currentTurnIndex" | "turnDeadlineAt" | "turnNotice"> {
    const current = prev.players[prev.currentTurnIndex];
    if (keepTurn) {
      return {
        currentTurnIndex: prev.currentTurnIndex,
        turnDeadlineAt: nextTurnDeadline(),
        turnNotice: {
          text: `${current.name} được thêm 1 lượt — tung tiếp!`,
          tone: "amber",
        },
      };
    }
    return {
      currentTurnIndex: getNextTurnIndex(prev.players, prev.currentTurnIndex),
      turnDeadlineAt: nextTurnDeadline(),
      turnNotice: fallbackNotice !== undefined ? fallbackNotice : prev.turnNotice,
    };
  }

  function finishOrRotateTurn(forceRotate = false) {
    const keepTurn = !forceRotate && bonusTurnPending;
    clearPendingTurnUi();
    setTurnTimeLeft(TURN_DURATION_SECONDS);
    commitGameState((prev) => ({
      ...prev,
      ...buildTurnAdvanceFields(prev, keepTurn, keepTurn ? undefined : null),
    }));
  }

  function handleResetGame() {
    if (!isHost || isSpectator) return;
    clearMoveTimers();
    setIsRolling(false);
    setIsMoving(false);
    clearPendingTurnUi();
    setLandedTileId(0);
    setActiveModal(null);
    setConfirmReset(false);
    setTurnTimeLeft(TURN_DURATION_SECONDS);
    commitGameState((prev) => createFreshGameState(prev));
    triggerShuffleDecks();
  }

  async function handleLeaveButtonClick() {
    if (!isOnline || !isMember || !onLeaveActiveGame || leavingGame) return;
    if (!confirmLeave) {
      setConfirmLeave(true);
      schedule(() => setConfirmLeave(false), 3200);
      return;
    }
    setLeavingGame(true);
    setConfirmLeave(false);
    clearMoveTimers();
    setNavOpen(false);
    await onLeaveActiveGame();
  }

  function handleDrawDeck(kind: "CHANCE" | "CHEST") {
    if (isShufflingDecks || activeModal?.type === "debt") return;
    const isChance = kind === "CHANCE";
    const deck = isChance ? chanceDeck : chestDeck;
    const idx = isChance ? chanceIndex : chestIndex;
    const drawn = deck[idx % deck.length];

    if (isChance) {
      setChanceIndex((i) => i + 1);
    } else {
      setChestIndex((i) => i + 1);
    }

    setFlippedDeck(kind);
    setRevealedCard(drawn);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    schedule(
      () => {
        setActiveModal({
          type: isChance ? "chance" : "chest",
          card: drawn,
        });
      },
      reducedMotion ? 0 : 420,
    );
  }

  function handleCloseModal() {
    const closingCard =
      activeModal?.type === "chance" || activeModal?.type === "chest"
        ? activeModal.card
        : null;
    setActiveModal(null);
    setFlippedDeck(null);
    if (closingCard && awaitingAction) {
      applyCardEffect(closingCard);
    }
  }

  function handleResetButtonClick() {
    if (!confirmReset) {
      setConfirmReset(true);
      schedule(() => setConfirmReset(false), 3200);
      return;
    }
    handleResetGame();
  }

  function handleRollDice(options?: { autoTimeout?: boolean }) {
    const autoTimeout = Boolean(options?.autoTimeout);
    if (
      !canControlTurn ||
      isRolling ||
      isMoving ||
      awaitingAction ||
      gameState.status === "FINISHED" ||
      activeModal?.type === "debt"
    ) {
      return;
    }
    clearMoveTimers();

    const nextDice = rollDicePair();
    const [d1, d2] = nextDice;
    const total = d1 + d2;
    const turnIdx = gameState.currentTurnIndex;
    const mover = gameState.players[turnIdx];
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    setIsRolling(true);
    setArrivalAction(null);
    setLandedTileId(null);
    setLastRentPaid(undefined);
    setTrailTileIds([]);

    // Special case: player currently in Jail must roll doubles; released after 3rd failed turn for turn 4
    if (mover.inJail && !isDoubleDice(d1, d2)) {
      const jailResult = resolveFailedJailRoll(mover.jailTurns ?? 0);
      schedule(() => {
        const time = nowTimeLabel();
        const jailNotice: TurnNotice = jailResult.releasedForNextTurn
          ? {
              text: `${mover.name} hết lượt ${MAX_JAIL_TURNS} trong tù — đã được thả cho lượt sau!`,
              tone: "emerald",
            }
          : {
              text: `${mover.name} ${autoTimeout ? "hết 20s, " : ""}tung ${d1}-${d2} (${jailResult.jailTurns}/${MAX_JAIL_TURNS}) — ở lại tù!`,
              tone: "rose",
            };
        commitGameState((prev) => {
          const current = prev.players[turnIdx];
          return {
            ...prev,
            dice: nextDice,
            players: prev.players.map((p, i) =>
              i === turnIdx
                ? {
                    ...p,
                    inJail: !jailResult.releasedForNextTurn,
                    jailTurns: jailResult.jailTurns,
                  }
                : p,
            ),
            currentTurnIndex: getNextTurnIndex(prev.players, turnIdx),
            turnDeadlineAt: nextTurnDeadline(),
            turnNotice: jailNotice,
            logs: [
              {
                id: `jail-stay-${Date.now()}`,
                time,
                actorName: current.name,
                actorColor: current.color,
                message: jailResult.releasedForNextTurn
                  ? `${autoTimeout ? "hết 20s tự tung " : "tung "}${d1} + ${d2} — đã hết lượt thứ ${MAX_JAIL_TURNS} trong tù nên được thả (lượt sau đi bình thường).`
                  : `${autoTimeout ? "hết 20s tự tung " : "tung được "}${d1} + ${d2} (lượt ${jailResult.jailTurns}/${MAX_JAIL_TURNS} trong tù) — tiếp tục ở Nhà Tù.`,
                tone: jailResult.releasedForNextTurn ? "normal" : "alert",
              },
              ...prev.logs.slice(0, 19),
            ],
          };
        });
        setIsRolling(false);
        setLandedTileId(JAIL_TILE_ID);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
      }, 320);
      return;
    }

    const escapedJail = mover.inJail && isDoubleDice(d1, d2);
    // Bonus pair (doubles or 1-6) always grants an extra turn with a fresh 20s countdown,
    // even when triggered by an auto-timeout roll (which still skips buying/opening on that landing).
    const earnedExtraTurn = !escapedJail && hasExtraTurn(d1, d2);
    const { path, finalPos, passedGo, salaryEarned } = resolveMove(
      mover.position,
      total,
      gameState.board.length,
    );
    const landedTile = gameState.board[finalPos];
    const owner = landedTile.ownerId
      ? gameState.players.find((p) => p.id === landedTile.ownerId)
      : undefined;
    const ownedEval = evaluateOwnedTileLanding(
      gameState.board,
      landedTile,
      mover.id,
      owner,
    );

    function finishMove() {
      const time = nowTimeLabel();

      // Case A: Landed on GO_TO_JAIL (tile 30) -> move straight to Jail (tile 10), no bonus turn
      if (landedTile.type === "GO_TO_JAIL") {
        commitGameState((prev) => {
          const current = prev.players[turnIdx];
          const updatedPlayers = prev.players.map((p, i) =>
            i === turnIdx
              ? {
                  ...p,
                  position: JAIL_TILE_ID,
                  inJail: true,
                  jailTurns: 0,
                  money: p.money + salaryEarned,
                }
              : p,
          );
          return {
            ...prev,
            dice: nextDice,
            players: updatedPlayers,
            currentTurnIndex: getNextTurnIndex(updatedPlayers, turnIdx),
            turnDeadlineAt: nextTurnDeadline(),
            turnNotice: {
              text: `${mover.name} bị đưa vào Nhà Tù!`,
              tone: "rose",
            },
            logs: [
              {
                id: `jail-in-${Date.now()}`,
                time,
                actorName: current.name,
                actorColor: current.color,
                message: `${autoTimeout ? "hết 20s tự tung và " : ""}dừng tại Vào Tù Ngay — bị đưa vào Nhà Tù.`,
                tone: "alert",
              },
              ...prev.logs.slice(0, 19),
            ],
          };
        });
        setIsMoving(false);
        setLandedTileId(JAIL_TILE_ID);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
        schedule(() => setTrailTileIds([]), 700);
        return;
      }

      const cashAfterGo = mover.money + salaryEarned;
      const taxDue = landedTile.type === "TAX" ? (landedTile.taxAmount ?? 0) : 0;
      const owesRent = Boolean(
        owner &&
          owner.id !== mover.id &&
          !owner.isBankrupt &&
          !ownedEval.ownerPresent &&
          ownedEval.rent > 0,
      );
      const mandatoryDue = owesRent ? ownedEval.rent : taxDue;
      const debtCreditor: Player | null = owesRent && owner ? owner : null;
      const creditorLabel = debtCreditor ? debtCreditor.name : "Ngân hàng";
      const dueKindLabel = owesRent ? "tiền thuê" : "thuế";
      const multTag =
        owesRent && ownedEval.isMonopolySet ? " (×1.5 bộ màu)" : "";
      const escapePrefix = escapedJail ? "tung cặp đôi thoát tù, " : "";
      const timeoutPrefix = autoTimeout ? "hết 20s — tự lắc " : "";

      // Case B: Owes more rent/tax than cash on hand -> sell assets or instant bankruptcy!
      if (mandatoryDue > 0 && cashAfterGo < mandatoryDue) {
        const sellableAssets = gameState.board.filter(
          (t) => t.ownerId === mover.id,
        );

        // No assets left to sell -> negative balance -> immediate defeat (Bankrupt)
        if (sellableAssets.length === 0) {
          commitGameState((prev) => {
            const current = prev.players[turnIdx];
            const updatedPlayers = prev.players.map((p, i) => {
              if (i === turnIdx) {
                return {
                  ...p,
                  position: finalPos,
                  inJail: false,
                  jailTurns: 0,
                  money: 0,
                  isBankrupt: true,
                };
              }
              if (debtCreditor && p.id === debtCreditor.id) {
                return { ...p, money: p.money + cashAfterGo };
              }
              return p;
            });
            const soleWinner = getActiveWinner(updatedPlayers);

            return {
              ...prev,
              dice: nextDice,
              players: updatedPlayers,
              status: soleWinner ? "FINISHED" : prev.status,
              currentTurnIndex: soleWinner
                ? updatedPlayers.findIndex((p) => p.id === soleWinner.id)
                : getNextTurnIndex(updatedPlayers, turnIdx),
              turnDeadlineAt: soleWinner ? undefined : nextTurnDeadline(),
              turnNotice: {
                text: `${mover.name} hết tiền và không còn nhà để bán — Phá sản!`,
                tone: "rose",
              },
              logs: [
                {
                  id: `bankrupt-${Date.now()}`,
                  time,
                  actorName: current.name,
                  actorColor: current.color,
                  message: `không đủ tiền trả ${formatMoney(mandatoryDue)} ${dueKindLabel} tại ${landedTile.name} và không có tài sản để bán — PHÁ SẢN (thua cuộc)!`,
                  tone: "alert",
                },
                ...prev.logs.slice(0, 19),
              ],
            };
          });
          setIsMoving(false);
          setLandedTileId(finalPos);
          setTurnTimeLeft(TURN_DURATION_SECONDS);
          schedule(() => setTrailTileIds([]), 700);
          return;
        }

        // Has assets to sell -> pause turn and open Debt / Sell Asset modal with fresh 20s
        commitGameState((prev) => {
          const current = prev.players[turnIdx];
          return {
            ...prev,
            dice: nextDice,
            turnDeadlineAt: nextTurnDeadline(),
            turnNotice: {
              text: `${mover.name} thiếu tiền ${dueKindLabel} (${formatMoney(mandatoryDue)}) — bán tài sản hoặc phá sản!`,
              tone: "rose",
            },
            players: prev.players.map((p, i) =>
              i === turnIdx
                ? {
                    ...p,
                    position: finalPos,
                    inJail: false,
                    jailTurns: 0,
                    money: cashAfterGo,
                  }
                : p,
            ),
            logs: [
              {
                id: `debt-${Date.now()}`,
                time,
                actorName: current.name,
                actorColor: current.color,
                message: `${timeoutPrefix}${escapePrefix}dừng tại ${landedTile.name}, cần trả ${formatMoney(mandatoryDue)}${multTag} ${dueKindLabel} cho ${creditorLabel} (đang thiếu ${formatMoney(mandatoryDue - cashAfterGo)} — cần bán tài sản hoặc phá sản).`,
                tone: "alert",
              },
              ...prev.logs.slice(0, 19),
            ],
          };
        });
        setIsMoving(false);
        setLandedTileId(finalPos);
        setBonusTurnPending(earnedExtraTurn);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
        setActiveModal({
          type: "debt",
          creditor: debtCreditor,
          tile: landedTile,
          amountOwed: mandatoryDue,
        });
        schedule(() => setTrailTileIds([]), 700);
        return;
      }

      // Case C: Normal landing — on autoTimeout, never buy or open any modal
      const paidRent = owesRent ? ownedEval.rent : 0;
      const paidTax = taxDue;
      const totalPaid = paidRent + paidTax;
      const isCardLanding =
        !autoTimeout &&
        (landedTile.type === "CHANCE" || landedTile.type === "CHEST");
      const nextAction = autoTimeout
        ? null
        : getTileAction(gameState.board, gameState.players, landedTile, mover);

      let notice: TurnNotice | null = null;
      let logDetail = `${timeoutPrefix}${escapePrefix}tung ${d1} + ${d2} = ${total}, dừng tại ${landedTile.name}`;

      if (passedGo) {
        logDetail += ` — qua Khởi Hành (+${formatMoney(salaryEarned)})`;
        notice = {
          text: `${mover.name} qua Khởi Hành (+${formatMoney(salaryEarned)})`,
          tone: "emerald",
        };
      }

      if (paidTax > 0) {
        logDetail += ` — nộp ${formatMoney(paidTax)} tiền thuế vào Ngân hàng.`;
        notice = {
          text: `${mover.name} nộp thuế -${formatMoney(paidTax)} tại ${landedTile.shortName}`,
          tone: "rose",
        };
      } else if (owner && owner.id !== mover.id && !owner.isBankrupt) {
        if (ownedEval.ownerPresent) {
          logDetail += ` — chủ nhà ${owner.name} đang ở ô này nên miễn tiền thuê!`;
          notice = {
            text: `Chủ nhà ${owner.name} ở đây — miễn tiền thuê!`,
            tone: "emerald",
          };
        } else if (paidRent > 0) {
          logDetail += ` — trả ${formatMoney(paidRent)} tiền thuê${multTag} cho ${owner.name}.`;
          if (!autoTimeout && ownedEval.canTakeover) {
            notice = {
              text: `Trả -${formatMoney(paidRent)}${multTag} cho ${owner.name} • Có thể mua lại!`,
              tone: "amber",
            };
          } else {
            const lockKind = autoTimeout
              ? "hết giờ, bỏ qua mua"
              : landedTile.type === "PROPERTY"
                ? "Khách sạn"
                : landedTile.type === "RAILROAD"
                  ? "Trạm ga"
                  : "Tiện ích";
            notice = {
              text: `Trả -${formatMoney(paidRent)}${multTag} cho ${owner.name} (${lockKind})`,
              tone: "rose",
            };
          }
        }
      } else if (autoTimeout) {
        logDetail += " (bỏ qua mua/mở thẻ).";
        if (!notice) {
          notice = {
            text: `${mover.name} hết 20s — tự lắc tới ${landedTile.shortName} (không mua/mở thẻ)`,
            tone: "amber",
          };
        }
      } else {
        logDetail += ".";
      }

      if (earnedExtraTurn) {
        const pairLabel = d1 === d2 ? `cặp đôi ${d1}-${d2}` : `cặp ${d1}-${d2}`;
        logDetail += ` Được thêm 1 lượt (${pairLabel})!`;
        if (autoTimeout || !notice) {
          notice = {
            text: autoTimeout
              ? `${mover.name} hết 20s tự lắc ra ${pairLabel} — thêm 1 lượt (20s mới)!`
              : `${mover.name} tung ${pairLabel} — được thêm 1 lượt!`,
            tone: "amber",
          };
        }
      }

      commitGameState((prev) => {
        const current = prev.players[turnIdx];
        const updatedPlayers = prev.players.map((p, i) => {
          if (i === turnIdx) {
            return {
              ...p,
              position: finalPos,
              inJail: false,
              jailTurns: 0,
              money: p.money + salaryEarned - totalPaid,
            };
          }
          if (owner && p.id === owner.id && paidRent > 0) {
            return { ...p, money: p.money + paidRent };
          }
          return p;
        });

        const shouldStayOnPlayer =
          Boolean(nextAction) || isCardLanding || earnedExtraTurn;
        const waitingForDecision = Boolean(nextAction) || isCardLanding;
        const nextDeadline = waitingForDecision
          ? Math.max(prev.turnDeadlineAt ?? 0, Date.now() + 5000)
          : nextTurnDeadline();

        return {
          ...prev,
          dice: nextDice,
          players: updatedPlayers,
          currentTurnIndex: shouldStayOnPlayer
            ? turnIdx
            : getNextTurnIndex(updatedPlayers, turnIdx),
          turnDeadlineAt: nextDeadline,
          turnNotice: notice,
          logs: [
            {
              id: `roll-${Date.now()}`,
              time,
              actorName: current.name,
              actorColor: current.color,
              message: logDetail,
              tone: totalPaid > 0 ? "alert" : passedGo ? "money" : "normal",
            },
            ...prev.logs.slice(0, 19),
          ],
        };
      });

      setIsMoving(false);
      setLandedTileId(finalPos);
      if (isCardLanding) {
        setAwaitingAction(true);
        setBonusTurnPending(earnedExtraTurn);
        setArrivalAction(null);
        // Auto-flip the matching Chance or Chest deck immediately upon arrival
        handleDrawDeck(landedTile.type === "CHANCE" ? "CHANCE" : "CHEST");
      } else if (nextAction) {
        setAwaitingAction(true);
        setBonusTurnPending(earnedExtraTurn);
        setArrivalAction(nextAction);
        if (paidRent > 0) setLastRentPaid(paidRent);
      } else {
        setBonusTurnPending(false);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
      }
      schedule(() => setTrailTileIds([]), 700);
    }

    schedule(() => {
      setGameState((prev) => ({
        ...prev,
        dice: nextDice,
        players: escapedJail
          ? prev.players.map((p, i) =>
              i === turnIdx ? { ...p, inJail: false, jailTurns: 0 } : p,
            )
          : prev.players,
      }));
      setIsRolling(false);

      if (reducedMotion || path.length === 0) {
        finishMove();
        return;
      }

      setIsMoving(true);
      const stepDelay = 135;

      path.forEach((tileId, stepIdx) => {
        schedule(() => {
          setGameState((prev) => ({
            ...prev,
            players: prev.players.map((p, i) =>
              i === turnIdx ? { ...p, position: tileId } : p,
            ),
          }));
          setStepKey((k) => k + 1);
          setTrailTileIds(path.slice(0, stepIdx + 1));

          if (stepIdx === path.length - 1) {
            finishMove();
          }
        }, stepIdx * stepDelay);
      });
    }, 320);
  }

  function handleTileClick(tile: BoardTile) {
    if (activeModal?.type === "debt") return;
    // Chance & Chest cards only flip automatically when a player lands on them
    if (tile.type === "CHANCE" || tile.type === "CHEST") return;
    if (tile.ownerId && tile.ownerId !== activePlayer.id) {
      const owner = gameState.players.find((p) => p.id === tile.ownerId);
      if (owner && !owner.isBankrupt) {
        setActiveModal({
          type: "takeover",
          tile,
          owner,
          rentPaid:
            awaitingAction && landedTileId === tile.id
              ? lastRentPaid
              : undefined,
        });
        return;
      }
    }
    if (tile.type === "PROPERTY") {
      if (tile.ownerId) {
        setActiveModal({ type: "build", tile });
      } else {
        setActiveModal({ type: "buy", tile });
      }
      return;
    }
    if (tile.price && !tile.ownerId) {
      setActiveModal({ type: "buy", tile });
    }
  }

  function handleConfirmBuy(tile: BoardTile) {
    const price = tile.price ?? 0;
    if (
      !canControlTurn ||
      activePlayer.position !== tile.id ||
      activePlayer.money < price
    ) {
      return;
    }
    const previewBoard = gameState.board.map((t) =>
      t.id === tile.id ? { ...t, ownerId: activePlayer.id, houses: 0 } : t,
    );
    const completedSet = hasFullColorSet(previewBoard, previewBoard[tile.id]);

    const shouldAdvance = awaitingAction;
    const keepTurn = bonusTurnPending;
    const buyNotice: TurnNotice | null = completedSet
      ? {
          text: `${activePlayer.name} đủ bộ cùng màu — tiền thuê ×1.5!`,
          tone: "amber",
        }
      : null;

    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      if (current.position !== tile.id || current.money < price) return prev;
      const updatedBoard = prev.board.map((t) =>
        t.id === tile.id ? { ...t, ownerId: current.id, houses: 0 } : t,
      );

      return {
        ...prev,
        players: prev.players.map((p, i) =>
          i === prev.currentTurnIndex ? { ...p, money: p.money - price } : p,
        ),
        board: updatedBoard,
        ...(shouldAdvance
          ? buildTurnAdvanceFields(prev, keepTurn, buyNotice)
          : buyNotice
            ? { turnNotice: buyNotice }
            : {}),
        logs: [
          {
            id: `buy-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: completedSet
              ? `mua ${tile.name} ($${price}) và hoàn tất BỘ CÙNG MÀU (×1.5 tiền thuê)!`
              : `mua thành công ${tile.name} với giá $${price}.`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });

    setActiveModal(null);
    if (shouldAdvance) {
      clearPendingTurnUi();
      setTurnTimeLeft(TURN_DURATION_SECONDS);
    }
  }

  function handleConfirmTakeover(
    tile: BoardTile,
    previousOwner: Player,
    price: number,
  ) {
    if (
      !canControlTurn ||
      activePlayer.position !== tile.id ||
      tile.type !== "PROPERTY" ||
      (tile.houses ?? 0) >= 5 ||
      activePlayer.money < price
    ) {
      return;
    }
    const previewBoard = gameState.board.map((t) =>
      t.id === tile.id ? { ...t, ownerId: activePlayer.id } : t,
    );
    const completedSet = hasFullColorSet(previewBoard, previewBoard[tile.id]);

    const shouldAdvance = awaitingAction;
    const keepTurn = bonusTurnPending;
    const takeoverNotice: TurnNotice = completedSet
      ? {
          text: `${activePlayer.name} mua lại & đủ bộ cùng màu (×1.5 thuê)!`,
          tone: "amber",
        }
      : {
          text: `${activePlayer.name} đã mua lại ${tile.shortName} (${formatMoney(price)})`,
          tone: "emerald",
        };

    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      if (current.position !== tile.id || current.money < price) return prev;
      const updatedBoard = prev.board.map((t) =>
        t.id === tile.id ? { ...t, ownerId: current.id } : t,
      );

      return {
        ...prev,
        players: prev.players.map((p, i) => {
          if (i === prev.currentTurnIndex) return { ...p, money: p.money - price };
          if (p.id === previousOwner.id) return { ...p, money: p.money + price };
          return p;
        }),
        board: updatedBoard,
        ...(shouldAdvance
          ? buildTurnAdvanceFields(prev, keepTurn, takeoverNotice)
          : { turnNotice: takeoverNotice }),
        logs: [
          {
            id: `takeover-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: completedSet
              ? `mua lại ${tile.name} từ ${previousOwner.name} (${formatMoney(price)}) và hoàn tất BỘ CÙNG MÀU (×1.5)!`
              : `mua lại ${tile.name} từ ${previousOwner.name} với giá ${formatMoney(price)}.`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });

    setActiveModal(null);
    if (shouldAdvance) {
      clearPendingTurnUi();
      setTurnTimeLeft(TURN_DURATION_SECONDS);
    }
  }

  function handleConfirmBuild(tile: BoardTile) {
    const cost = tile.houseCost ?? 150;
    const nextLevel = Math.min((tile.houses ?? 0) + 1, 5);
    if (
      !canControlTurn ||
      activePlayer.position !== tile.id ||
      tile.ownerId !== activePlayer.id ||
      activePlayer.money < cost
    ) {
      return;
    }

    const shouldAdvance = awaitingAction;
    const keepTurn = bonusTurnPending;

    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      if (current.position !== tile.id || current.money < cost) return prev;
      return {
        ...prev,
        players: prev.players.map((p, i) =>
          i === prev.currentTurnIndex ? { ...p, money: p.money - cost } : p,
        ),
        board: prev.board.map((t) =>
          t.id === tile.id ? { ...t, houses: nextLevel } : t,
        ),
        ...(shouldAdvance ? buildTurnAdvanceFields(prev, keepTurn, null) : {}),
        logs: [
          {
            id: `build-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message:
              nextLevel === 5
                ? `xây Khách sạn tại ${tile.name} (-$${cost}).`
                : `xây thêm nhà cấp ${nextLevel} tại ${tile.name} (-$${cost}).`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });
    setActiveModal(null);
    if (shouldAdvance) {
      clearPendingTurnUi();
      setTurnTimeLeft(TURN_DURATION_SECONDS);
    }
  }

  function handleSellToSystem(asset: BoardTile) {
    if (!canControlTurn) return;
    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      // Verify against latest board state so rapid double-clicks cannot credit twice
      const latestAsset = prev.board[asset.id];
      if (!latestAsset || latestAsset.ownerId !== current.id) return prev;
      const price = calculateSystemSellPrice(latestAsset);
      return {
        ...prev,
        players: prev.players.map((p, i) =>
          i === prev.currentTurnIndex ? { ...p, money: p.money + price } : p,
        ),
        board: prev.board.map((t) =>
          t.id === latestAsset.id
            ? {
                ...t,
                ownerId: undefined,
                houses: t.type === "PROPERTY" ? 0 : undefined,
              }
            : t,
        ),
        logs: [
          {
            id: `sell-sys-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: `bán ${latestAsset.name} cho hệ thống thu về +${formatMoney(price)}.`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });
  }

  function handleSellToPlayer(asset: BoardTile, buyer: Player) {
    if (!canControlTurn) return;
    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      const latestAsset = prev.board[asset.id];
      const latestBuyer = prev.players.find((p) => p.id === buyer.id);
      if (!latestAsset || latestAsset.ownerId !== current.id) return prev;
      const price = calculatePlayerSellPrice(latestAsset);
      if (!latestBuyer || latestBuyer.isBankrupt || latestBuyer.money < price) {
        return prev;
      }
      return {
        ...prev,
        players: prev.players.map((p, i) => {
          if (i === prev.currentTurnIndex) return { ...p, money: p.money + price };
          if (p.id === buyer.id) return { ...p, money: p.money - price };
          return p;
        }),
        board: prev.board.map((t) =>
          t.id === latestAsset.id ? { ...t, ownerId: buyer.id } : t,
        ),
        logs: [
          {
            id: `sell-plr-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: `bán ${latestAsset.name} cho ${buyer.name} thu về +${formatMoney(price)}.`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });
  }

  function handlePayDebt(
    creditor: Player | null,
    tile: BoardTile,
    amount: number,
  ) {
    if (!canControlTurn || activePlayer.money < amount) return;
    const creditorLabel = creditor ? creditor.name : "Ngân hàng";
    const keepTurn = bonusTurnPending;
    const paidNotice: TurnNotice = {
      text: `${activePlayer.name} đã thanh toán ${formatMoney(amount)} cho ${creditorLabel}!`,
      tone: "emerald",
    };
    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      if (current.money < amount) return prev;
      return {
        ...prev,
        players: prev.players.map((p, i) => {
          if (i === prev.currentTurnIndex) return { ...p, money: p.money - amount };
          if (creditor && p.id === creditor.id) {
            return { ...p, money: p.money + amount };
          }
          return p;
        }),
        ...buildTurnAdvanceFields(prev, keepTurn, paidNotice),
        logs: [
          {
            id: `pay-debt-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: `đã bán tài sản và thanh toán đủ ${formatMoney(amount)} tại ${tile.name} cho ${creditorLabel}.`,
            tone: "money",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });
    setActiveModal(null);
    clearPendingTurnUi();
    setTurnTimeLeft(TURN_DURATION_SECONDS);
  }

  function handleDeclareBankrupt(creditor: Player | null, tile: BoardTile) {
    if (!canControlTurn) return;
    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      const remainingCash = Math.max(0, current.money);
      const updatedPlayers = prev.players.map((p, i) => {
        if (i === prev.currentTurnIndex) {
          return { ...p, money: 0, isBankrupt: true, inJail: false, jailTurns: 0 };
        }
        if (creditor && p.id === creditor.id) {
          return { ...p, money: p.money + remainingCash };
        }
        return p;
      });
      const soleWinner = getActiveWinner(updatedPlayers);

      return {
        ...prev,
        players: updatedPlayers,
        board: prev.board.map((t) =>
          t.ownerId === current.id
            ? {
                ...t,
                ownerId: undefined,
                houses: t.type === "PROPERTY" ? 0 : undefined,
              }
            : t,
        ),
        status: soleWinner ? "FINISHED" : prev.status,
        currentTurnIndex: soleWinner
          ? updatedPlayers.findIndex((p) => p.id === soleWinner.id)
          : getNextTurnIndex(updatedPlayers, prev.currentTurnIndex),
        turnDeadlineAt: soleWinner ? undefined : nextTurnDeadline(),
        turnNotice: {
          text: `${current.name} đã tuyên bố Phá sản (thua cuộc)!`,
          tone: "rose",
        },
        logs: [
          {
            id: `forfeit-${Date.now()}`,
            time: "Vừa xong",
            actorName: current.name,
            actorColor: current.color,
            message: `tuyên bố PHÁ SẢN tại ${tile.name} (thua cuộc, toàn bộ tài sản trả về hệ thống).`,
            tone: "alert",
          },
          ...prev.logs.slice(0, 19),
        ],
      };
    });
    setActiveModal(null);
    clearPendingTurnUi();
    setTurnTimeLeft(TURN_DURATION_SECONDS);
  }

  function applyCardEffect(card: CardModalData) {
    const delta = card.amountDelta ?? 0;
    const cardLabel = card.kind === "CHANCE" ? "Cơ Hội" : "Khí Vận";
    const currentTile = gameState.board[activePlayer.position] ?? gameState.board[0];

    if (delta < 0) {
      const cost = Math.abs(delta);
      if (activePlayer.money < cost) {
        const sellable = gameState.board.filter(
          (t) => t.ownerId === activePlayer.id,
        );
        if (sellable.length === 0) {
          handleDeclareBankrupt(null, currentTile);
          return;
        }
        setAwaitingAction(false);
        setTurnTimeLeft(TURN_DURATION_SECONDS);
        commitGameState((prev) => ({
          ...prev,
          turnDeadlineAt: nextTurnDeadline(),
          turnNotice: {
            text: `${activePlayer.name} thiếu tiền đóng thẻ ${cardLabel} (${formatMoney(cost)})!`,
            tone: "rose",
          },
        }));
        setActiveModal({
          type: "debt",
          creditor: null,
          tile: currentTile,
          amountOwed: cost,
        });
        return;
      }
    }

    const keepTurn = bonusTurnPending;
    const cardNotice: TurnNotice | null =
      delta !== 0
        ? {
            text: `${activePlayer.name} ${delta > 0 ? "+" : "-"}${formatMoney(Math.abs(delta))} từ thẻ ${cardLabel}!`,
            tone: delta > 0 ? "emerald" : "rose",
          }
        : null;

    commitGameState((prev) => {
      const current = prev.players[prev.currentTurnIndex];
      return {
        ...prev,
        players:
          delta !== 0
            ? prev.players.map((p, i) =>
                i === prev.currentTurnIndex ? { ...p, money: p.money + delta } : p,
              )
            : prev.players,
        ...buildTurnAdvanceFields(prev, keepTurn, cardNotice),
        logs:
          delta !== 0
            ? [
                {
                  id: `card-fx-${Date.now()}`,
                  time: nowTimeLabel(),
                  actorName: current.name,
                  actorColor: current.color,
                  message: `thẻ ${cardLabel}: ${card.title} (${delta > 0 ? "+" : "-"}${formatMoney(Math.abs(delta))}).`,
                  tone: delta > 0 ? "money" : "alert",
                },
                ...prev.logs.slice(0, 19),
              ]
            : prev.logs,
      };
    });
    clearPendingTurnUi();
    setTurnTimeLeft(TURN_DURATION_SECONDS);
  }

  function handleConfirmCard() {
    const drawnCard =
      activeModal?.type === "chance" || activeModal?.type === "chest"
        ? activeModal.card
        : null;
    setActiveModal(null);
    setFlippedDeck(null);
    if (drawnCard && awaitingAction) {
      applyCardEffect(drawnCard);
    }
  }

  // Synced 20-second turn countdown derived from shared `gameState.turnDeadlineAt`
  useEffect(() => {
    if (
      gameState.status !== "PLAYING" ||
      (!isOnline && isSpectator) ||
      !gameState.turnDeadlineAt
    ) {
      return;
    }
    const deadline = gameState.turnDeadlineAt;
    const interval = window.setInterval(() => {
      setTurnTimeLeft(getRemainingTurnSeconds(deadline));
    }, 250);
    return () => window.clearInterval(interval);
  }, [gameState.status, gameState.turnDeadlineAt, isOnline, isSpectator]);

  // Keep latest timeout handler synced outside render for React 19 purity
  const timeoutActionRef = useRef<() => void>(() => {});
  useEffect(() => {
    timeoutActionRef.current = () => {
      if (!canControlTurn) return;
      if (activeModal?.type === "debt") {
        handleDeclareBankrupt(activeModal.creditor, activeModal.tile);
        return;
      }
      if (awaitingAction) {
        setActiveModal(null);
        setFlippedDeck(null);
        const time = nowTimeLabel();
        const keepingBonus = bonusTurnPending;
        clearPendingTurnUi();
        setTurnTimeLeft(TURN_DURATION_SECONDS);
        commitGameState((prev) => {
          const current = prev.players[prev.currentTurnIndex];
          return {
            ...prev,
            ...buildTurnAdvanceFields(
              prev,
              keepingBonus,
              keepingBonus
                ? undefined
                : {
                    text: `${current.name} hết 20s — tự bỏ qua và đổi lượt!`,
                    tone: "amber",
                  },
            ),
            logs: [
              {
                id: `timeout-skip-${Date.now()}`,
                time,
                actorName: current.name,
                actorColor: current.color,
                message: keepingBonus
                  ? "hết 20s — bỏ qua thao tác và bắt đầu lượt tung thêm (20s mới)."
                  : "hết 20s — tự bỏ qua thao tác (không mua/mở thẻ) và chuyển lượt.",
                tone: "alert",
              },
              ...prev.logs.slice(0, 19),
            ],
          };
        });
        return;
      }
      setActiveModal(null);
      setFlippedDeck(null);
      handleRollDice({ autoTimeout: true });
    };
  });

  useEffect(() => {
    if (
      turnTimeLeft !== 0 ||
      gameState.status !== "PLAYING" ||
      !canControlTurn ||
      isRolling ||
      isMoving ||
      isShufflingDecks ||
      timedOutEpochRef.current === turnEpoch
    ) {
      return;
    }
    timedOutEpochRef.current = turnEpoch;
    timeoutActionRef.current();
  }, [
    turnTimeLeft,
    turnEpoch,
    gameState.status,
    canControlTurn,
    isRolling,
    isMoving,
    isShufflingDecks,
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {/* Slide-out Left Navigation Drawer (replaces top navbar so board fits 100dvh with zero scroll) */}
      <div
        aria-hidden={!navOpen}
        onClick={() => setNavOpen(false)}
        className={`fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-200 ${
          navOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Menu điều hướng"
        aria-hidden={!navOpen}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[82vw] flex-col justify-between border-r-2 border-border bg-white p-4 shadow-2xl transition-transform duration-250 ease-out ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-4 overflow-y-auto">
          {/* Drawer Brand + Close */}
          <div className="flex items-center justify-between border-b-2 border-border/70 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-[0_2px_0_#047857]">
                <DiceIcon className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <p className="font-display text-lg font-extrabold text-ink">
                  Cờ Tỷ Phú
                </p>
                <p className="text-[11px] font-bold text-ink-muted">
                  {isOnline
                    ? `Phòng #${gameState.roomCode} • Online`
                    : `Phòng #${gameState.roomCode} • Demo`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              aria-label="Đóng menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-soft text-ink hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Navigation */}
          <nav aria-label="Điều hướng" className="space-y-1.5">
            <p className="px-1 text-[11px] font-extrabold tracking-wide text-ink-muted uppercase">
              Điều hướng
            </p>
            {onLeaveToHome ? (
              <button
                type="button"
                onClick={() => {
                  setNavOpen(false);
                  onLeaveToHome();
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border-2 border-border bg-surface-soft px-3 text-sm font-extrabold text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <UsersIcon className="h-4 w-4" />
                Về Sảnh tạo / vào phòng
              </button>
            ) : (
              <Link
                href="/"
                onClick={() => setNavOpen(false)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border-2 border-border bg-surface-soft px-3 text-sm font-extrabold text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <UsersIcon className="h-4 w-4" />
                Về Sảnh tạo / vào phòng
              </Link>
            )}
          </nav>

          {/* Room Controls */}
          <div className="space-y-1.5 border-t-2 border-border/70 pt-3">
            <p className="px-1 text-[11px] font-extrabold tracking-wide text-ink-muted uppercase">
              Điều khiển phòng
            </p>

            {!isOnline && (
              <button
                type="button"
                onClick={() => setDemoSpectator((prev) => !prev)}
                aria-pressed={isSpectator}
                className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border-2 px-3 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                  isSpectator
                    ? "border-violet-500 bg-violet-100 text-violet-950"
                    : "border-border bg-surface-soft text-ink hover:bg-slate-100"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <EyeIcon className="h-4 w-4" />
                  Chế độ Khán giả
                </span>
                <span className="text-xs">{isSpectator ? "BẬT" : "TẮT"}</span>
              </button>
            )}

            {isHost && !isSpectator && (
              <button
                type="button"
                onClick={() => {
                  if (confirmReset) {
                    handleResetGame();
                    setNavOpen(false);
                  } else {
                    handleResetButtonClick();
                  }
                }}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  confirmReset
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                }`}
              >
                <ResetIcon className="h-4 w-4" />
                {confirmReset
                  ? "Bấm lần nữa để Reset ván"
                  : "Reset ván (Chủ phòng)"}
              </button>
            )}

            {isOnline && isMember && onLeaveActiveGame && (
              <button
                type="button"
                disabled={leavingGame}
                onClick={() => void handleLeaveButtonClick()}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-left text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-60 ${
                  confirmLeave
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100"
                }`}
              >
                <ArrowRightIcon className="h-4 w-4 shrink-0" />
                <span>
                  {leavingGame
                    ? "Đang rời phòng..."
                    : confirmLeave
                      ? "Bấm lần nữa để rời & bán tài sản"
                      : "Rời phòng (bán tài sản về hệ thống)"}
                </span>
              </button>
            )}

            {!isOnline && (
              <>
                <button
                  type="button"
                  disabled={isRolling || isMoving || activeModal?.type === "debt"}
                  onClick={() => {
                    finishOrRotateTurn(true);
                    setNavOpen(false);
                  }}
                  className="flex min-h-10 w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-white px-3 text-xs font-extrabold text-ink hover:bg-slate-100 disabled:opacity-50"
                >
                  <span>Đổi lượt nhanh</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal({ type: "buy", tile: defaultBuyTile });
                      setNavOpen(false);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100"
                  >
                    <CoinsIcon className="h-3.5 w-3.5" />
                    Mua đất
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal({ type: "build", tile: defaultBuildTile });
                      setNavOpen(false);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                  >
                    <HomeIcon className="h-3.5 w-3.5" />
                    Xây nhà
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="border-t border-border/60 pt-2.5 text-[11px] font-semibold text-ink-muted">
          Nhấn vào từng người chơi quanh bàn cờ để xem thẻ tài sản chi tiết.
        </p>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1">
        <div className="game-workspace mx-auto w-full max-w-[1440px] px-2 py-2 sm:px-4">
          {isSpectator && (
            <SpectatorBanner
              roomCode={gameState.roomCode}
              onExitSpectator={
                isOnline ? undefined : () => setDemoSpectator(false)
              }
            />
          )}

          {/* Card-Table Layout: Left Menu Tab + Player Seats Surrounding the 11x11 Board */}
          <div
            aria-label="Bàn chơi Cờ Tỷ Phú"
            className="card-table-layout"
          >
            {/* Compact Left Menu Tab (slides out full nav drawer without taking board height) */}
            <div className="menu-area flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                aria-expanded={navOpen}
                aria-label="Mở menu điều hướng"
                className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-border bg-white px-2.5 py-1 text-xs font-extrabold text-ink shadow-[0_3px_0_#d5cec0] transition-colors hover:border-brand hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MenuIcon className="h-4 w-4 shrink-0 text-brand" />
                <span className="truncate">Menu</span>
              </button>
            </div>

            {gameState.players.map((player, idx) => (
              <div key={player.id} className={`seat-area-${idx + 1} min-w-0`}>
                <PlayerSeatCard
                  player={player}
                  isCurrentTurn={
                    idx === gameState.currentTurnIndex && !player.isBankrupt
                  }
                  turnTimeLeft={turnTimeLeft}
                  turnEpoch={turnEpoch}
                  resetKey={shuffleKey}
                  showTimer={
                    gameState.status === "PLAYING" &&
                    (isOnline || !isSpectator)
                  }
                  onInspect={(playerId) =>
                    setActiveModal({ type: "player", playerId })
                  }
                />
              </div>
            ))}

            {/* Center Wide Rectangular Board (PC & Landscape) / Square Board (Portrait) */}
            <div className="board-area board-fit min-w-0">
              <GameBoard
                board={gameState.board}
                players={gameState.players}
                currentTurnIndex={gameState.currentTurnIndex}
                nextPlayerName={nextPlayer.name}
                status={gameState.status}
                winner={winner}
                isHost={isHost}
                dice={gameState.dice}
                isRolling={isRolling}
                isMoving={isMoving}
                isSpectator={isSpectator}
                canControlTurn={canControlTurn}
                awaitingAction={awaitingAction}
                bonusTurnPending={bonusTurnPending}
                turnTimeLeft={turnTimeLeft}
                isShufflingDecks={isShufflingDecks}
                shuffleKey={shuffleKey}
                flippedDeck={flippedDeck}
                revealedCard={revealedCard}
                logCount={gameState.logs.length}
                turnNotice={turnNotice}
                trailTileIds={trailTileIds}
                landedTileId={landedTileId}
                stepKey={stepKey}
                arrivalAction={arrivalAction}
                onRollDice={() => handleRollDice()}
                onEndTurn={() => finishOrRotateTurn()}
                onResetGame={handleResetGame}
                onOpenLogs={() => setActiveModal({ type: "logs" })}
                onTileClick={handleTileClick}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Modals: Buy, Build, Takeover, Debt-Sell, Chance, Community Chest & Match Logs */}
      <GameModals
        modal={activeModal}
        board={gameState.board}
        players={gameState.players}
        activePlayer={activePlayer}
        logs={gameState.logs}
        onClose={handleCloseModal}
        onConfirmBuy={handleConfirmBuy}
        onConfirmBuild={handleConfirmBuild}
        onConfirmTakeover={handleConfirmTakeover}
        onSellToSystem={handleSellToSystem}
        onSellToPlayer={handleSellToPlayer}
        onPayDebt={handlePayDebt}
        onDeclareBankrupt={handleDeclareBankrupt}
        onConfirmCard={handleConfirmCard}
      />
    </div>
  );
}
