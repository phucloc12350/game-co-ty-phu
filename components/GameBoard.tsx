"use client";

import {
  formatMoney,
  getMonopolyTileIds,
  getTileGridPosition,
  hasExtraTurn,
  MAX_JAIL_TURNS,
  PROPERTY_GROUP_COLORS,
  type BoardTile,
  type CardModalData,
  type Player,
  type RoomStatus,
  type TileSide,
} from "@/lib/mockGame";
import {
  LandmarkIcon,
  PlayerAvatarIcon,
  PropertyBuildings3D,
} from "./BoardArtwork";
import {
  ArrowRightIcon,
  BoltIcon,
  CarIcon,
  ClockIcon,
  CoinsIcon,
  CrownIcon,
  DiceIcon,
  EyeIcon,
  FlagIcon,
  GiftIcon,
  LockIcon,
  LogIcon,
  QuestionIcon,
  ResetIcon,
  SparklesIcon,
  TrainIcon,
} from "./Icons";

export interface ArrivalAction {
  label: string;
  tile: BoardTile;
}

export interface TurnNotice {
  text: string;
  tone: "emerald" | "amber" | "rose";
}

interface GameBoardProps {
  board: BoardTile[];
  players: Player[];
  currentTurnIndex: number;
  nextPlayerName: string;
  status: RoomStatus;
  winner: Player | null;
  isHost: boolean;
  dice: [number, number];
  isRolling: boolean;
  isMoving: boolean;
  isSpectator: boolean;
  canControlTurn: boolean;
  awaitingAction: boolean;
  bonusTurnPending: boolean;
  turnTimeLeft: number;
  isShufflingDecks: boolean;
  shuffleKey: number;
  flippedDeck: "CHANCE" | "CHEST" | null;
  revealedCard: CardModalData | null;
  logCount: number;
  turnNotice: TurnNotice | null;
  trailTileIds: number[];
  landedTileId: number | null;
  stepKey: number;
  arrivalAction: ArrivalAction | null;
  onRollDice: () => void;
  onEndTurn: () => void;
  onResetGame: () => void;
  onOpenLogs: () => void;
  onTileClick: (tile: BoardTile) => void;
}

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

function DiceFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  const isRedPip = value === 1 || value === 4;

  return (
    <div
      className={`board-center-dice clay-dice flex h-9 w-9 items-center justify-center rounded-xl @[460px]:h-12 @[460px]:w-12 @[580px]:h-14 @[580px]:w-14 @[580px]:rounded-2xl ${
        rolling ? "animate-dice-roll" : ""
      }`}
      aria-label={`Xúc xắc mặt ${value}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        {pips.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={value === 1 ? 12 : 8.5}
            fill={isRedPip ? "#E11D48" : "#0F172A"}
          />
        ))}
      </svg>
    </div>
  );
}

function getColorBarPosition(side: TileSide): string {
  switch (side) {
    case "bottom":
      return "top-0 inset-x-0 h-1.5 @[480px]:h-2.5";
    case "top":
      return "bottom-0 inset-x-0 h-1.5 @[480px]:h-2.5";
    case "left":
      return "right-0 inset-y-0 w-1.5 @[480px]:w-2.5";
    case "right":
      return "left-0 inset-y-0 w-1.5 @[480px]:w-2.5";
    default:
      return "";
  }
}

function getContentPadding(side: TileSide, hasBar: boolean): string {
  if (!hasBar) return "p-0.5 @[480px]:p-1";
  switch (side) {
    case "bottom":
      return "pt-2 pb-0.5 px-0.5 @[480px]:pt-3 @[480px]:pb-1 @[480px]:px-1";
    case "top":
      return "pb-2 pt-0.5 px-0.5 @[480px]:pb-3 @[480px]:pt-1 @[480px]:px-1";
    case "left":
      return "pr-2 pl-0.5 py-0.5 @[480px]:pr-3 @[480px]:pl-1 @[480px]:py-1";
    case "right":
      return "pl-2 pr-0.5 py-0.5 @[480px]:pl-3 @[480px]:pr-1 @[480px]:py-1";
    default:
      return "p-1";
  }
}

function TileSpecialIcon({ type }: { type: BoardTile["type"] }) {
  const cls = "tile-special-icon h-2.5 w-2.5 @[480px]:h-4 @[480px]:w-4 shrink-0";
  switch (type) {
    case "GO":
      return <FlagIcon className={`${cls} text-emerald-700`} />;
    case "JAIL":
      return <LockIcon className={`${cls} text-amber-800`} />;
    case "FREE_PARKING":
      return <CarIcon className={`${cls} text-sky-700`} />;
    case "GO_TO_JAIL":
      return <LockIcon className={`${cls} text-rose-700`} />;
    case "CHANCE":
      return <QuestionIcon className={`${cls} text-amber-700`} />;
    case "CHEST":
      return <GiftIcon className={`${cls} text-sky-700`} />;
    case "RAILROAD":
      return <TrainIcon className={`${cls} text-slate-700`} />;
    case "UTILITY":
      return <BoltIcon className={`${cls} text-violet-700`} />;
    case "TAX":
      return <CoinsIcon className={`${cls} text-rose-700`} />;
    default:
      return null;
  }
}

function getTileSurface(type: BoardTile["type"]): string {
  switch (type) {
    case "GO":
      return "bg-emerald-100/90 hover:bg-emerald-100";
    case "JAIL":
      return "bg-amber-100/85 hover:bg-amber-100";
    case "FREE_PARKING":
      return "bg-sky-100/85 hover:bg-sky-100";
    case "GO_TO_JAIL":
      return "bg-rose-100/85 hover:bg-rose-100";
    case "CHANCE":
      return "bg-amber-50 hover:bg-amber-100/70";
    case "CHEST":
      return "bg-sky-50 hover:bg-sky-100/70";
    case "TAX":
      return "bg-rose-50/70 hover:bg-rose-100/60";
    default:
      return "bg-white hover:bg-emerald-50/50";
  }
}

function BoardCardDeck({
  kind,
  isShuffling,
  shuffleKey,
  isFlipped,
  revealedCard,
  positionClass,
}: {
  kind: "CHANCE" | "CHEST";
  isShuffling: boolean;
  shuffleKey: number;
  isFlipped: boolean;
  revealedCard: CardModalData | null;
  positionClass: string;
}) {
  const isChance = kind === "CHANCE";
  const label = isChance ? "Cơ Hội" : "Khí Vận";

  return (
    <div
      aria-label={`Bộ bài ${label} (tự lật khi quân cờ dừng tại ô ${label})`}
      className={`board-card-deck card-deck-perspective pointer-events-none absolute z-20 h-11 w-20 select-none @[460px]:h-[68px] @[460px]:w-32 @[640px]:h-[92px] @[640px]:w-44 ${positionClass}`}
    >
      {/* Stacked deck under-cards (riffle apart during shuffle) */}
      <span
        key={`a-${shuffleKey}`}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-xl border-2 ${
          isChance
            ? "border-orange-300 bg-orange-200"
            : "border-sky-300 bg-sky-200"
        } ${isShuffling ? "animate-shuffle-a" : ""}`}
      />
      <span
        key={`b-${shuffleKey}`}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-xl border-2 ${
          isChance
            ? "border-amber-300 bg-amber-100"
            : "border-cyan-300 bg-cyan-100"
        } ${isShuffling ? "animate-shuffle-b" : ""}`}
      />

      {/* Top 3D Flippable Card (flips automatically only when landing on matching tile) */}
      <span
        key={`top-${shuffleKey}`}
        className={`card-flip-inner block ${isFlipped ? "is-flipped" : ""} ${
          isShuffling ? "animate-shuffle-top" : ""
        }`}
      >
        {/* Front Face (Card Back Design) */}
        <span
          className={`card-face flex flex-col items-center justify-center rounded-xl border-2 px-1.5 text-white shadow-[0_4px_10px_rgba(15,23,42,0.2)] ${
            isChance
              ? "border-amber-200 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500"
              : "border-sky-200 bg-gradient-to-br from-sky-500 via-cyan-600 to-emerald-600"
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-lg border border-dashed border-white/45"
          />
          <span className="flex items-center gap-1 @[640px]:gap-1.5">
            {isChance ? (
              <SparklesIcon className="h-3 w-3 shrink-0 @[460px]:h-4 @[460px]:w-4 @[640px]:h-5 @[640px]:w-5" />
            ) : (
              <GiftIcon className="h-3 w-3 shrink-0 @[460px]:h-4 @[460px]:w-4 @[640px]:h-5 @[640px]:w-5" />
            )}
            <span className="board-deck-label font-display text-[10px] leading-none font-extrabold tracking-wide uppercase @[460px]:text-xs @[640px]:text-base">
              {label}
            </span>
          </span>
          {isShuffling && (
            <span className="mt-0.5 hidden text-[9px] font-bold text-white/90 @[460px]:inline @[640px]:text-[11px]">
              Đang xào bài...
            </span>
          )}
        </span>

        {/* Back Face (Revealed Drawn Card Face when flipped 180deg) */}
        <span
          className={`card-face card-face-back flex flex-col items-center justify-center rounded-xl border-2 bg-white px-2 text-center shadow-lg ${
            isChance ? "border-orange-400" : "border-sky-400"
          }`}
        >
          <span
            className={`text-[8px] font-black tracking-wide uppercase @[640px]:text-[10px] ${
              isChance ? "text-orange-600" : "text-sky-700"
            }`}
          >
            {label}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[8.5px] leading-tight font-extrabold text-ink @[460px]:text-[10px] @[640px]:text-xs">
            {revealedCard?.title ?? label}
          </span>
        </span>
      </span>
    </div>
  );
}

export function GameBoard({
  board,
  players,
  currentTurnIndex,
  nextPlayerName,
  status,
  winner,
  isHost,
  dice,
  isRolling,
  isMoving,
  isSpectator,
  canControlTurn,
  awaitingAction,
  bonusTurnPending,
  turnTimeLeft,
  isShufflingDecks,
  shuffleKey,
  flippedDeck,
  revealedCard,
  logCount,
  turnNotice,
  trailTileIds,
  landedTileId,
  stepKey,
  arrivalAction,
  onRollDice,
  onEndTurn,
  onResetGame,
  onOpenLogs,
  onTileClick,
}: GameBoardProps) {
  const activePlayer = players[currentTurnIndex] ?? players[0];
  const playerMap = new Map(players.map((p, idx) => [p.id, { ...p, index: idx }]));
  const playersByTile = new Map<number, Array<Player & { index: number }>>();
  const trailSet = new Set(trailTileIds);
  const monopolyTileIds = getMonopolyTileIds(board);

  players.forEach((p, idx) => {
    if (p.isBankrupt) return;
    const list = playersByTile.get(p.position) ?? [];
    list.push({ ...p, index: idx });
    playersByTile.set(p.position, list);
  });

  const isBusy = isRolling || isMoving;

  return (
    <div className="clay-card flex h-full w-full flex-col overflow-hidden p-1 @[480px]:p-2.5">
      <div
        className="monopoly-grid board-stage min-h-0 flex-1 gap-[1.5px] rounded-xl bg-slate-300/90 p-[1.5px] @[480px]:gap-[2px] @[480px]:p-[2px]"
        role="region"
        aria-label="Bàn cờ Tỷ Phú 11x11 gồm 40 ô"
      >
        {/* 40 Perimeter Tiles */}
        {board.map((tile) => {
          const { row, col, side } = getTileGridPosition(tile.id);
          const owner = tile.ownerId ? playerMap.get(tile.ownerId) : undefined;
          const occupants = playersByTile.get(tile.id) ?? [];
          const groupStyle = tile.group
            ? PROPERTY_GROUP_COLORS[tile.group]
            : undefined;
          const isCorner = side === "corner";
          const houses = tile.houses ?? 0;
          const isActiveTile = activePlayer.position === tile.id;
          const isLanded = landedTileId === tile.id;
          const isTrail = trailSet.has(tile.id) && !isActiveTile;
          const isMonopolySet = monopolyTileIds.has(tile.id);

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onTileClick(tile)}
              style={{
                gridRow: row,
                gridColumn: col,
                ...(isActiveTile && !isLanded && !isMonopolySet
                  ? { boxShadow: `inset 0 0 0 2px ${activePlayer.color}` }
                  : {}),
              }}
              title={`${tile.name}${tile.price ? ` • ${formatMoney(tile.price)}` : ""}${isMonopolySet ? " • Bộ cùng màu (×1.5 tiền thuê)" : ""}`}
              aria-label={`Ô ${tile.id}: ${tile.name}${owner ? `, chủ sở hữu ${owner.name}` : ""}${isMonopolySet ? ", bộ cùng màu nhân 1.5 tiền thuê" : ""}${isActiveTile ? `, vị trí hiện tại của ${activePlayer.name}` : ""}`}
              className={`tile-cell tile-side-${side} group relative flex h-full w-full min-h-0 min-w-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[4px] text-center transition-[background-color,box-shadow,transform] duration-200 focus-visible:z-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${isMonopolySet ? "monopoly-set-tile z-[5]" : getTileSurface(tile.type)} ${getContentPadding(side, Boolean(groupStyle))} ${
                isLanded
                  ? "z-20 bg-amber-100/95 ring-2 ring-amber-500 animate-tile-landed"
                  : isTrail
                    ? "z-10 bg-amber-100/75 ring-1 ring-amber-400/70"
                    : isActiveTile
                      ? "z-10"
                      : ""
              }`}
            >
              {/* Property Color Group Bar */}
              {groupStyle && (
                <span
                  className={`tile-color-bar tile-bar-${side} absolute ${getColorBarPosition(side)}`}
                  style={{ backgroundColor: groupStyle.bar }}
                  aria-hidden="true"
                />
              )}

              {/* Full Color Set Multiplier Badge (x1.5) */}
              {isMonopolySet && (
                <span
                  aria-hidden="true"
                  className="tile-monopoly-badge pointer-events-none absolute top-0.5 right-0.5 z-10 rounded bg-amber-400 px-1 py-px text-[6.5px] leading-none font-black text-slate-950 shadow-xs ring-1 ring-white @[480px]:text-[8px]"
                >
                  ×1.5
                </span>
              )}

              {/* 3D Isometric Houses / Hotel (Option C, roof colored by current owner) when owned, or Landmark Icon when unowned */}
              {tile.type === "PROPERTY" && owner ? (
                <PropertyBuildings3D houses={houses} ownerColor={owner.color} />
              ) : tile.landmark ? (
                <span
                  className="board-landmark-icon pointer-events-none z-10 flex items-center justify-center opacity-75"
                  style={{ color: groupStyle?.bar ?? "#475569" }}
                >
                  <LandmarkIcon
                    landmark={tile.landmark}
                    className="h-3.5 w-3.5 @[640px]:h-4 @[640px]:w-4"
                  />
                </span>
              ) : null}

              {/* Special Icon for Non-Property Tiles */}
              {!groupStyle && (
                <div className="tile-special-wrap mt-0.5 flex items-center justify-center">
                  <TileSpecialIcon type={tile.type} />
                </div>
              )}

              {/* Tile Name */}
              <span
                className={`tile-label z-10 line-clamp-2 w-full leading-[1.05] font-extrabold text-ink ${
                  isCorner
                    ? "tile-label-corner text-[6.5px] @[420px]:text-[8.5px] @[560px]:text-[10.5px]"
                    : "text-[5.5px] @[420px]:text-[7.5px] @[560px]:text-[9px]"
                }`}
              >
                {tile.shortName}
              </span>

              {/* Price or GO reward (hidden when board < 460px via container query) */}
              {tile.price ? (
                <span className="board-price-label text-[8px] leading-none font-bold text-ink-muted tabular-nums">
                  {formatMoney(tile.price)}
                </span>
              ) : tile.type === "GO" ? (
                <span className="board-price-label text-[8px] font-extrabold text-emerald-800">
                  +$200
                </span>
              ) : null}

              {/* Owner Colored Strip */}
              {owner && (
                <span
                  className={`${tile.type === "PROPERTY" ? "tile-owner-strip-prop " : ""}h-1 w-3/4 shrink-0 rounded-full @[480px]:h-1.5`}
                  style={{ backgroundColor: owner.color }}
                  aria-hidden="true"
                />
              )}

              {/* Active Player Pawns on this Tile (Mascot Characters) */}
              {occupants.length > 0 && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
                  {occupants.map((p) => {
                    const isTurnOwner = p.index === currentTurnIndex;
                    return (
                      <span
                        key={isTurnOwner ? `${p.id}-${stepKey}` : p.id}
                        style={{ backgroundColor: p.color }}
                        className={`tile-pawn flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-white shadow-[0_2px_4px_rgba(15,23,42,0.35)] @[460px]:h-6 @[460px]:w-6 ${
                          isTurnOwner
                            ? "scale-110 ring-2 ring-amber-400"
                            : "opacity-95"
                        } ${isTurnOwner && (isMoving || isLanded) ? "animate-pawn-hop" : ""}`}
                      >
                        <PlayerAvatarIcon
                          avatar={p.avatar}
                          className="tile-pawn-icon h-3 w-3 @[460px]:h-4 @[460px]:w-4"
                        />
                      </span>
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}

        {/* Center 9x9 Arena: Clean Dice & Turn Controls + Floating Match Log Button */}
        <div
          style={{ gridRow: "2 / 11", gridColumn: "2 / 11" }}
          className="relative flex min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-board-felt via-[#eef8f1] to-board-felt-deep p-2.5 @[460px]:p-4 @[640px]:p-6"
        >
          {/* Subtle Inner Board Frame */}
          <div
            className="pointer-events-none absolute inset-1.5 rounded-lg border-2 border-dashed border-emerald-700/15 @[460px]:inset-3"
            aria-hidden="true"
          />

          {/* Compact Match Log Trigger Button (opens popup modal) */}
          <button
            type="button"
            onClick={onOpenLogs}
            aria-label={`Mở nhật ký ván đấu (${logCount} sự kiện)`}
            className="board-log-btn absolute top-2.5 right-2.5 z-20 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-emerald-900/15 bg-white/92 px-2.5 py-1 text-[10px] font-extrabold text-emerald-950 shadow-xs backdrop-blur-xs transition-colors hover:border-emerald-500 hover:bg-white @[460px]:top-4 @[460px]:right-4 @[460px]:min-h-9 @[460px]:px-3 @[460px]:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <LogIcon className="h-3.5 w-3.5 text-emerald-700 @[460px]:h-4 @[460px]:w-4" />
            <span>Nhật ký</span>
            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-900 tabular-nums @[460px]:text-[10px]">
              {logCount}
            </span>
          </button>

          {/* Deck 1 (Top-Right below Log button): Cơ Hội (non-clickable, auto-flips on landing) */}
          <BoardCardDeck
            kind="CHANCE"
            isShuffling={isShufflingDecks}
            shuffleKey={shuffleKey}
            isFlipped={flippedDeck === "CHANCE"}
            revealedCard={flippedDeck === "CHANCE" ? revealedCard : null}
            positionClass="board-deck-chance top-12 right-2.5 @[460px]:top-16 @[460px]:right-4 @[640px]:top-[4.25rem] @[640px]:right-5"
          />

          {/* Deck 2 (Bottom-Left): Khí Vận (non-clickable, auto-flips on landing) */}
          <BoardCardDeck
            kind="CHEST"
            isShuffling={isShufflingDecks}
            shuffleKey={shuffleKey}
            isFlipped={flippedDeck === "CHEST"}
            revealedCard={flippedDeck === "CHEST" ? revealedCard : null}
            positionClass="board-deck-chest bottom-2.5 left-2.5 @[460px]:bottom-4 @[460px]:left-4 @[640px]:bottom-5 @[640px]:left-5"
          />

          {/* Main Centered Controls */}
          <div className="board-center-stack relative z-10 flex w-full max-w-md flex-col items-center justify-center gap-2 text-center @[460px]:gap-3.5">
            <div className="flex flex-col items-center">
              <span className="board-center-title font-display text-sm font-extrabold tracking-wide text-emerald-900 uppercase @[460px]:text-xl @[640px]:text-3xl">
                Cờ Tỷ Phú
              </span>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                <div className="board-turn-pill inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-ink shadow-xs @[460px]:px-3.5 @[460px]:py-1 @[460px]:text-sm">
                  <span
                    className="board-turn-avatar flex h-4 w-4 shrink-0 items-center justify-center rounded-full @[460px]:h-5 @[460px]:w-5"
                    style={{ backgroundColor: activePlayer.color }}
                    aria-hidden="true"
                  >
                    <PlayerAvatarIcon
                      avatar={activePlayer.avatar}
                      className="h-3 w-3 @[460px]:h-3.5 @[460px]:w-3.5"
                    />
                  </span>
                  <span className="truncate">
                    {isMoving
                      ? `${activePlayer.name} đang di chuyển...`
                      : `Lượt của ${activePlayer.name}`}
                  </span>
                </div>

                {/* 20s Turn Countdown Pill */}
                {status === "PLAYING" && !isSpectator && (
                  <span
                    aria-label={`Còn ${turnTimeLeft} giây`}
                    className={`board-timer-pill inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10px] font-extrabold tabular-nums shadow-xs @[460px]:px-2.5 @[460px]:py-1 @[460px]:text-xs ${
                      turnTimeLeft <= 5
                        ? "animate-pulse border-rose-400 bg-rose-100 text-rose-800"
                        : turnTimeLeft <= 8
                          ? "border-amber-400 bg-amber-100 text-amber-950"
                          : "border-emerald-200 bg-white/95 text-emerald-900"
                    }`}
                  >
                    <ClockIcon className="h-3 w-3 shrink-0 @[460px]:h-3.5 @[460px]:w-3.5" />
                    {turnTimeLeft}s
                  </span>
                )}
              </div>

              {turnNotice && (
                <p
                  role="status"
                  className={`board-notice-pill mt-1.5 inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold @[460px]:text-xs ${
                    turnNotice.tone === "rose"
                      ? "border-rose-300 bg-rose-100 text-rose-900"
                      : turnNotice.tone === "amber"
                        ? "border-amber-300 bg-amber-100 text-amber-950"
                        : "border-emerald-300 bg-emerald-100 text-emerald-900"
                  }`}
                >
                  <CoinsIcon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{turnNotice.text}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 @[460px]:gap-4">
              <DiceFace value={dice[0]} rolling={isRolling} />
              <DiceFace value={dice[1]} rolling={isRolling} />
            </div>

            <p className="board-dice-sum text-[11px] font-extrabold text-emerald-900 tabular-nums @[460px]:text-sm">
              Tổng: {dice[0] + dice[1]}
              {hasExtraTurn(dice[0], dice[1])
                ? dice[0] === dice[1]
                  ? " (Cặp đôi — thêm lượt!)"
                  : " (Cặp 1-6 — thêm lượt!)"
                : ""}
            </p>

            {activePlayer.inJail && status !== "FINISHED" && (
              <p className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950 @[460px]:text-xs">
                <LockIcon className="h-3 w-3 shrink-0" />
                Trong tù (lượt {(activePlayer.jailTurns ?? 0) + 1}/{MAX_JAIL_TURNS}) — tung cặp đôi để ra tù
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {status === "FINISHED" && winner ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-400 bg-amber-100 px-4 py-1.5 font-display text-sm font-extrabold text-amber-950 @[460px]:text-base">
                    <CrownIcon className="h-4 w-4 text-amber-700" />
                    {winner.name} chiến thắng!
                  </div>
                  {isHost && !isSpectator && (
                    <button
                      type="button"
                      onClick={onResetGame}
                      className="clay-btn inline-flex min-h-10 cursor-pointer items-center gap-1.5 border-emerald-700 bg-brand px-4 py-1.5 text-xs text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600 @[460px]:text-sm"
                    >
                      <ResetIcon className="h-4 w-4" />
                      Chơi ván mới (Chủ phòng)
                    </button>
                  )}
                </div>
              ) : isSpectator ? (
                <button
                  type="button"
                  disabled
                  className="clay-btn inline-flex min-h-9 cursor-not-allowed items-center justify-center gap-1.5 border-slate-300 bg-slate-200 px-4 py-1.5 text-xs text-slate-500 shadow-none @[460px]:min-h-11 @[460px]:px-5 @[460px]:text-sm"
                >
                  <EyeIcon className="h-4 w-4" />
                  <span>Khán giả chỉ xem</span>
                </button>
              ) : !canControlTurn ? (
                <button
                  type="button"
                  disabled
                  className="clay-btn inline-flex min-h-9 cursor-not-allowed items-center justify-center gap-1.5 border-slate-300 bg-white/85 px-4 py-1.5 text-xs text-ink-muted shadow-none @[460px]:min-h-11 @[460px]:px-5 @[460px]:text-sm"
                >
                  <DiceIcon className="h-4 w-4" />
                  <span>Đang chờ lượt của {activePlayer.name}...</span>
                </button>
              ) : awaitingAction && !isBusy ? (
                <>
                  {arrivalAction && (
                    <button
                      type="button"
                      onClick={() => onTileClick(arrivalAction.tile)}
                      className="clay-btn inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-emerald-700 bg-brand px-3.5 py-1.5 text-xs text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600 @[460px]:min-h-11 @[460px]:px-4 @[460px]:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <span className="max-w-36 truncate @[460px]:max-w-52">
                        {arrivalAction.label}
                      </span>
                      <ArrowRightIcon className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onEndTurn}
                    className="clay-btn inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-amber-700 bg-accent px-3.5 py-1.5 text-xs text-slate-950 shadow-[0_4px_0_#b45309] hover:bg-amber-400 @[460px]:min-h-11 @[460px]:px-4 @[460px]:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                  >
                    <span>
                      {bonusTurnPending
                        ? "Tiếp tục thêm lượt"
                        : `Qua lượt → ${nextPlayerName}`}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onRollDice}
                  className="board-center-cta clay-btn inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 border-amber-700 bg-accent px-5 py-2 text-xs text-slate-950 shadow-[0_4px_0_#b45309] hover:bg-amber-400 disabled:opacity-65 @[460px]:min-h-12 @[460px]:px-7 @[460px]:text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
                >
                  <DiceIcon className="h-4 w-4 @[460px]:h-5 @[460px]:w-5" />
                  <span>
                    {isRolling
                      ? "Đang tung..."
                      : isMoving
                        ? "Đang đi..."
                        : activePlayer.inJail
                          ? "Tung ra tù"
                          : "Tung xúc xắc"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
