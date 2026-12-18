"use client";

import { useEffect, useRef } from "react";
import {
  calculatePlayerSellPrice,
  calculateSystemSellPrice,
  calculateTakeoverPrice,
  calculateTileRent,
  evaluateOwnedTileLanding,
  formatMoney,
  hasFullColorSet,
  MONOPOLY_RENT_MULTIPLIER,
  PROPERTY_GROUP_COLORS,
  type BoardTile,
  type CardModalData,
  type GameLog,
  type Player,
} from "@/lib/mockGame";
import {
  Hotel3DIcon,
  House3DIcon,
  PlayerAvatarIcon,
} from "./BoardArtwork";
import {
  BoltIcon,
  CheckIcon,
  CoinsIcon,
  GiftIcon,
  HomeIcon,
  HotelIcon,
  LockIcon,
  LogIcon,
  SparklesIcon,
  TrainIcon,
  XIcon,
} from "./Icons";

export type ActiveModal =
  | { type: "buy"; tile: BoardTile }
  | { type: "build"; tile: BoardTile }
  | { type: "takeover"; tile: BoardTile; owner: Player; rentPaid?: number }
  | { type: "debt"; creditor: Player | null; tile: BoardTile; amountOwed: number }
  | { type: "player"; playerId: string }
  | { type: "chance"; card: CardModalData }
  | { type: "chest"; card: CardModalData }
  | { type: "logs" }
  | null;

interface GameModalsProps {
  modal: ActiveModal;
  board: BoardTile[];
  players: Player[];
  activePlayer: Player;
  logs: GameLog[];
  onClose: () => void;
  onConfirmBuy?: (tile: BoardTile) => void;
  onConfirmBuild?: (tile: BoardTile) => void;
  onConfirmTakeover?: (tile: BoardTile, owner: Player, price: number) => void;
  onSellToSystem?: (tile: BoardTile) => void;
  onSellToPlayer?: (tile: BoardTile, buyer: Player) => void;
  onPayDebt?: (creditor: Player | null, tile: BoardTile, amount: number) => void;
  onDeclareBankrupt?: (creditor: Player | null, tile: BoardTile) => void;
  onConfirmCard?: () => void;
}

export function GameModals({
  modal,
  board,
  players,
  activePlayer,
  logs,
  onClose,
  onConfirmBuy,
  onConfirmBuild,
  onConfirmTakeover,
  onSellToSystem,
  onSellToPlayer,
  onPayDebt,
  onDeclareBankrupt,
  onConfirmCard,
}: GameModalsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modal && !dialog.open) {
      dialog.showModal();
    } else if (!modal && dialog.open) {
      dialog.close();
    }
  }, [modal]);

  if (!modal) {
    return (
      <dialog
        ref={dialogRef}
        className="hidden"
        aria-hidden="true"
      />
    );
  }

  const isLockedModal = modal.type === "debt";

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (!isLockedModal && e.target === dialogRef.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (!isLockedModal) onClose();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="game-modal-title"
      className="game-modal-dialog m-auto w-[calc(100%-1.5rem)] max-w-md max-h-[calc(100dvh-1rem)] overflow-visible rounded-3xl bg-transparent p-0 text-ink outline-none"
    >
      <div className="game-modal-card clay-card relative max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain p-0">
        {/* Close icon button (hidden when player must resolve debt or bankrupt) */}
        {!isLockedModal && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="game-modal-close absolute top-3 right-3 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-xs transition-colors hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}

        {modal.type === "buy" && (
          <BuyPropertyContent
            tile={modal.tile}
            player={activePlayer}
            onClose={onClose}
            onConfirm={() => onConfirmBuy?.(modal.tile)}
          />
        )}

        {modal.type === "build" && (
          <BuildHouseContent
            tile={modal.tile}
            isMonopolySet={hasFullColorSet(board, modal.tile)}
            player={activePlayer}
            onClose={onClose}
            onConfirm={() => onConfirmBuild?.(modal.tile)}
          />
        )}

        {modal.type === "takeover" && (
          <TakeoverPropertyContent
            board={board}
            tile={modal.tile}
            owner={modal.owner}
            visitor={activePlayer}
            rentPaid={modal.rentPaid}
            onClose={onClose}
            onConfirm={(price) =>
              onConfirmTakeover?.(modal.tile, modal.owner, price)
            }
          />
        )}

        {modal.type === "debt" && (
          <DebtResolutionContent
            board={board}
            players={players}
            debtor={activePlayer}
            creditor={modal.creditor}
            tile={modal.tile}
            amountOwed={modal.amountOwed}
            onSellToSystem={(asset) => onSellToSystem?.(asset)}
            onSellToPlayer={(asset, buyer) => onSellToPlayer?.(asset, buyer)}
            onPayDebt={() =>
              onPayDebt?.(modal.creditor, modal.tile, modal.amountOwed)
            }
            onDeclareBankrupt={() =>
              onDeclareBankrupt?.(modal.creditor, modal.tile)
            }
          />
        )}

        {(modal.type === "chance" || modal.type === "chest") && (
          <CardModalContent
            card={modal.card}
            onClose={() => (onConfirmCard ? onConfirmCard() : onClose())}
          />
        )}

        {modal.type === "logs" && (
          <MatchLogsContent logs={logs} onClose={onClose} />
        )}

        {modal.type === "player" && (
          <PlayerDetailContent
            player={
              players.find((p) => p.id === modal.playerId) ?? activePlayer
            }
            board={board}
            isCurrentTurn={modal.playerId === activePlayer.id}
            onClose={onClose}
          />
        )}
      </div>
    </dialog>
  );
}

function BuyPropertyContent({
  tile,
  player,
  onClose,
  onConfirm,
}: {
  tile: BoardTile;
  player: Player;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const groupStyle = tile.group
    ? PROPERTY_GROUP_COLORS[tile.group]
    : { bar: "#334155", label: "Bất động sản đặc biệt" };
  const price = tile.price ?? 200;
  const isStandingHere = player.position === tile.id;
  const canBuy = isStandingHere && player.money >= price;
  const rents = tile.rents ?? [20, 100, 300, 750, 925, 1100];

  return (
    <div>
      {/* Title Deed Header */}
      <div
        className="px-6 pt-6 pb-5 text-white"
        style={{ backgroundColor: groupStyle.bar }}
      >
        <p className="text-xs font-extrabold tracking-wider uppercase opacity-90">
          Chứng nhận quyền sở hữu • {groupStyle.label}
        </p>
        <h2
          id="game-modal-title"
          className="mt-1 pr-10 font-display text-2xl font-extrabold"
        >
          {tile.name}
        </h2>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-sm font-extrabold backdrop-blur-xs">
          <CoinsIcon className="h-4 w-4" />
          Giá mua: {formatMoney(price)}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-4 p-5 sm:p-6">
        {/* Rent Schedule */}
        <div className="rounded-2xl border-2 border-border bg-surface-soft p-3.5">
          <p className="mb-2 text-xs font-extrabold tracking-wide text-ink-muted uppercase">
            Bảng tiền thuê dự kiến
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            <dt className="font-semibold text-ink-muted">Đất trống</dt>
            <dd className="text-right font-extrabold text-ink tabular-nums">
              {formatMoney(rents[0])}
            </dd>
            <dt className="font-semibold text-ink-muted">1 ngôi nhà</dt>
            <dd className="text-right font-extrabold text-ink tabular-nums">
              {formatMoney(rents[1])}
            </dd>
            <dt className="font-semibold text-ink-muted">2 ngôi nhà</dt>
            <dd className="text-right font-extrabold text-ink tabular-nums">
              {formatMoney(rents[2])}
            </dd>
            <dt className="font-semibold text-ink-muted">3 ngôi nhà</dt>
            <dd className="text-right font-extrabold text-ink tabular-nums">
              {formatMoney(rents[3])}
            </dd>
            <dt className="font-semibold text-ink-muted">Khách sạn</dt>
            <dd className="text-right font-extrabold text-rose-700 tabular-nums">
              {formatMoney(rents[5])}
            </dd>
          </dl>
        </div>

        {/* Balance Preview */}
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm">
          <span className="font-bold text-emerald-950">
            Số dư của {player.name} sau khi mua
          </span>
          <span
            className={`font-display text-lg font-extrabold tabular-nums ${
              player.money >= price ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {formatMoney(player.money - price)}
          </span>
        </div>

        {!isStandingHere && (
          <p className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            Chỉ được mua khi quân cờ của bạn dừng đúng tại ô này.
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="clay-btn min-h-12 flex-1 cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            Bỏ qua
          </button>
          <button
            type="button"
            disabled={!canBuy}
            onClick={onConfirm}
            className="clay-btn flex min-h-12 flex-[1.4] cursor-pointer items-center justify-center gap-1.5 border-emerald-700 bg-brand px-4 text-sm text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <CheckIcon className="h-4 w-4" />
            Mua ngay ({formatMoney(price)})
          </button>
        </div>
      </div>
    </div>
  );
}

function BuildHouseContent({
  tile,
  isMonopolySet,
  player,
  onClose,
  onConfirm,
}: {
  tile: BoardTile;
  isMonopolySet: boolean;
  player: Player;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const groupStyle = tile.group
    ? PROPERTY_GROUP_COLORS[tile.group]
    : { bar: "#059669", label: "Khu đô thị" };
  const currentLevel = tile.houses ?? 0;
  const isMaxed = currentLevel >= 5;
  const nextLevel = Math.min(currentLevel + 1, 5);
  const houseCost = tile.houseCost ?? 150;
  const rents = tile.rents ?? [18, 90, 250, 700, 875, 1050];
  const mult = isMonopolySet ? MONOPOLY_RENT_MULTIPLIER : 1;
  const currentRent = Math.round((rents[currentLevel] ?? rents[0]) * mult);
  const nextRent = Math.round((rents[nextLevel] ?? rents[5]) * mult);
  const isStandingHere = player.position === tile.id && tile.ownerId === player.id;
  const canBuild = isStandingHere && !isMaxed && player.money >= houseCost;

  return (
    <div>
      <div
        className="px-6 pt-6 pb-5 text-white"
        style={{ backgroundColor: groupStyle.bar }}
      >
        <p className="text-xs font-extrabold tracking-wider uppercase opacity-90">
          Nâng cấp công trình • {groupStyle.label}
        </p>
        <h2
          id="game-modal-title"
          className="mt-1 pr-10 font-display text-2xl font-extrabold"
        >
          {tile.name}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold opacity-95">
            Chi phí mỗi cấp: {formatMoney(houseCost)}
          </span>
          {isMonopolySet && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
              <SparklesIcon className="h-3 w-3" />
              Đủ bộ cùng màu ×1.5 thuê
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {/* Visual Level Stepper (4 Houses + 1 Hotel) */}
        <div className="rounded-2xl border-2 border-border bg-surface-soft p-4">
          <div className="mb-3 flex items-center justify-between text-xs font-extrabold text-ink-muted">
            <span>TIẾN ĐỘ XÂY DỰNG</span>
            <span className="text-ink">
              {currentLevel === 5
                ? "Đạt tối đa (Khách sạn)"
                : `${currentLevel}/4 nhà`}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((step) => {
              const built = currentLevel >= step;
              const isNext = !isMaxed && step === nextLevel;
              const isHotel = step === 5;
              return (
                <div
                  key={step}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 py-2.5 ${
                    built
                      ? isHotel
                        ? "border-rose-500 bg-rose-100 text-rose-700"
                        : "border-emerald-500 bg-emerald-100 text-emerald-700"
                      : isNext
                        ? "border-dashed border-amber-500 bg-amber-50 text-amber-700"
                        : "border-slate-200 bg-white text-slate-400"
                  }`}
                >
                  {isHotel ? (
                    <HotelIcon className="h-5 w-5" />
                  ) : (
                    <HomeIcon className="h-5 w-5" />
                  )}
                  <span className="mt-1 text-[10px] font-extrabold">
                    {isHotel ? "KS" : `Nhà ${step}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rent Upgrade Comparison */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-border bg-white p-3 text-center">
            <p className="text-[11px] font-bold text-ink-muted">
              Tiền thuê hiện tại
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-ink tabular-nums">
              {formatMoney(currentRent)}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3 text-center">
            <p className="text-[11px] font-bold text-emerald-900">
              {isMaxed ? "Mức tối đa" : "Sau khi nâng cấp"}
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-emerald-700 tabular-nums">
              {formatMoney(nextRent)}
            </p>
          </div>
        </div>

        {/* Actions */}
        {!isStandingHere && !isMaxed && (
          <p className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            Chỉ được xây thêm nhà khi quân cờ của bạn đứng đúng tại ô này.
          </p>
        )}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="clay-btn min-h-12 flex-1 cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!canBuild}
            onClick={onConfirm}
            className="clay-btn flex min-h-12 flex-[1.5] cursor-pointer items-center justify-center gap-1.5 border-amber-700 bg-accent px-4 text-sm text-slate-950 shadow-[0_4px_0_#b45309] hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
          >
            {isMaxed ? (
              "Đã có Khách sạn"
            ) : (
              <>
                {nextLevel === 5 ? (
                  <HotelIcon className="h-4 w-4" />
                ) : (
                  <HomeIcon className="h-4 w-4" />
                )}
                {nextLevel === 5
                  ? `Xây Khách sạn (${formatMoney(houseCost)})`
                  : `Xây +1 nhà (${formatMoney(houseCost)})`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function CardModalContent({
  card,
  onClose,
}: {
  card: CardModalData;
  onClose: () => void;
}) {
  const isChance = card.kind === "CHANCE";
  const isPositive = (card.amountDelta ?? 0) >= 0;

  return (
    <div className="animate-modal-card-flip">
      {/* Vibrant Card Banner */}
      <div
        className={`flex flex-col items-center px-6 pt-7 pb-6 text-center text-white ${
          isChance
            ? "bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500"
            : "bg-gradient-to-br from-sky-500 via-cyan-600 to-emerald-600"
        }`}
      >
        <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/60 bg-white/20 shadow-inner">
          {isChance ? (
            <SparklesIcon className="h-8 w-8 text-white" />
          ) : (
            <GiftIcon className="h-8 w-8 text-white" />
          )}
        </span>
        <span className="rounded-full bg-black/20 px-3 py-0.5 text-[11px] font-extrabold tracking-widest uppercase">
          {isChance ? "Thẻ Cơ Hội" : "Thẻ Khí Vận"}
        </span>
        <h2
          id="game-modal-title"
          className="mt-2 font-display text-2xl leading-snug font-extrabold"
        >
          {card.title}
        </h2>
      </div>

      {/* Card Description + Effect */}
      <div className="space-y-4 p-5 text-center sm:p-6">
        <p className="text-sm leading-relaxed font-semibold text-ink-muted">
          {card.description}
        </p>

        <div
          className={`inline-flex items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-sm font-extrabold ${
            isPositive
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          <CoinsIcon className="h-4 w-4 shrink-0" />
          <span>{card.effectLabel}</span>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onClose}
            className={`clay-btn min-h-12 w-full cursor-pointer px-5 text-base text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              isChance
                ? "border-orange-700 bg-orange-500 shadow-[0_4px_0_#c2410c] hover:bg-orange-600 focus-visible:ring-orange-500"
                : "border-sky-700 bg-sky-600 shadow-[0_4px_0_#0369a1] hover:bg-sky-700 focus-visible:ring-sky-600"
            }`}
          >
            Xác nhận & Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}

function TakeoverPropertyContent({
  board,
  tile,
  owner,
  visitor,
  rentPaid,
  onClose,
  onConfirm,
}: {
  board: BoardTile[];
  tile: BoardTile;
  owner: Player;
  visitor: Player;
  rentPaid?: number;
  onClose: () => void;
  onConfirm: (price: number) => void;
}) {
  const groupStyle = tile.group
    ? PROPERTY_GROUP_COLORS[tile.group]
    : {
        bar: tile.type === "RAILROAD" ? "#334155" : "#6D28D9",
        label: tile.type === "RAILROAD" ? "Trạm Ga" : "Tiện Ích",
      };
  const evalResult = evaluateOwnedTileLanding(board, tile, visitor.id, owner);
  const houses = tile.houses ?? 0;
  const isHotel = tile.type === "PROPERTY" && houses >= 5;
  const isNonBuyableType =
    tile.type === "RAILROAD" || tile.type === "UTILITY";
  const isStandingHere = visitor.position === tile.id;
  const canBuyBack =
    isStandingHere &&
    evalResult.canTakeover &&
    visitor.money >= evalResult.takeoverPrice;

  return (
    <div>
      <div
        className="px-6 pt-6 pb-5 text-white"
        style={{ backgroundColor: groupStyle.bar }}
      >
        <p className="text-xs font-extrabold tracking-wider uppercase opacity-90">
          Tài sản của {owner.name} • {groupStyle.label}
        </p>
        <h2
          id="game-modal-title"
          className="mt-1 pr-10 font-display text-2xl font-extrabold"
        >
          {tile.name}
        </h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-extrabold backdrop-blur-xs">
            <span
              className="h-2.5 w-2.5 rounded-full ring-1 ring-white"
              style={{ backgroundColor: owner.color }}
              aria-hidden="true"
            />
            Chủ sở hữu: {owner.name}
          </span>
          {evalResult.isMonopolySet && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
              <SparklesIcon className="h-3 w-3" />
              Bộ cùng màu ×1.5
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {/* Rent status */}
        {evalResult.ownerPresent ? (
          <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-950">
            Chủ nhà <strong>{owner.name}</strong> đang đứng ngay tại ô này —{" "}
            <span className="text-emerald-700">miễn 100% tiền thuê</span> và
            không thể mua lại.
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-border bg-surface-soft p-3.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-ink-muted">
                {rentPaid !== undefined ? "Tiền thuê đã thanh toán" : "Tiền thuê hiện tại"}
              </span>
              <span className="font-display text-xl font-extrabold text-rose-700 tabular-nums">
                {formatMoney(rentPaid ?? evalResult.rent)}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-ink-muted">
              {tile.type === "PROPERTY"
                ? isHotel
                  ? "Cấp hiện tại: Khách sạn (tối đa)"
                  : `Cấp hiện tại: ${houses === 0 ? "Đất trống" : `${houses} ngôi nhà`}`
                : tile.type === "RAILROAD"
                  ? "Tính theo số Trạm Ga chủ nhà đang sở hữu"
                  : "Tính theo số Tiện Ích chủ nhà đang sở hữu"}
              {evalResult.isMonopolySet
                ? ` • Gốc ${formatMoney(evalResult.baseRent)} × 1.5 bộ màu`
                : ""}
            </p>
          </div>
        )}

        {/* Takeover option or restriction reason */}
        {evalResult.canTakeover ? (
          <div className="space-y-2.5 rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-3.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-extrabold text-amber-950">
                Giá mua lại (×1.5 giá trị đất + nhà)
              </span>
              <span className="font-display text-xl font-extrabold text-amber-900 tabular-nums">
                {formatMoney(evalResult.takeoverPrice)}
              </span>
            </div>
            <p className="text-xs font-semibold text-amber-900">
              Số dư của {visitor.name} sau khi mua lại:{" "}
              <strong
                className={
                  visitor.money >= evalResult.takeoverPrice
                    ? "text-emerald-800"
                    : "text-rose-700"
                }
              >
                {formatMoney(visitor.money - evalResult.takeoverPrice)}
              </strong>
            </p>
            {!isStandingHere && (
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                <LockIcon className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                Chỉ được mua lại khi quân cờ của bạn dừng đúng tại ô này.
              </p>
            )}
          </div>
        ) : !evalResult.ownerPresent ? (
          <div className="flex items-start gap-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 text-xs font-bold text-slate-700">
            <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <span>
              {isHotel
                ? "Ô này đã lên Khách sạn nên chỉ thu tiền thuê tương ứng, không thể mua lại."
                : isNonBuyableType
                  ? "Trạm ga / Nhà máy điện nước đã có chủ chỉ thu tiền thuê, không thể mua lại."
                  : "Không thể mua lại ô này."}
            </span>
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="clay-btn min-h-12 flex-1 cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            {evalResult.canTakeover ? "Không mua lại" : "Đóng"}
          </button>
          {evalResult.canTakeover && (
            <button
              type="button"
              disabled={!canBuyBack}
              onClick={() => onConfirm(evalResult.takeoverPrice)}
              className="clay-btn flex min-h-12 flex-[1.5] cursor-pointer items-center justify-center gap-1.5 border-amber-700 bg-accent px-4 text-sm text-slate-950 shadow-[0_4px_0_#b45309] hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
            >
              <CheckIcon className="h-4 w-4" />
              Mua lại ({formatMoney(evalResult.takeoverPrice)})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DebtResolutionContent({
  board,
  players,
  debtor,
  creditor,
  tile,
  amountOwed,
  onSellToSystem,
  onSellToPlayer,
  onPayDebt,
  onDeclareBankrupt,
}: {
  board: BoardTile[];
  players: Player[];
  debtor: Player;
  creditor: Player | null;
  tile: BoardTile;
  amountOwed: number;
  onSellToSystem: (asset: BoardTile) => void;
  onSellToPlayer: (asset: BoardTile, buyer: Player) => void;
  onPayDebt: () => void;
  onDeclareBankrupt: () => void;
}) {
  const ownedAssets = board.filter((t) => t.ownerId === debtor.id);
  const potentialBuyers = players.filter(
    (p) => p.id !== debtor.id && !p.isBankrupt,
  );
  const shortfall = Math.max(0, amountOwed - debtor.money);
  const canPayNow = debtor.money >= amountOwed;
  const creditorLabel = creditor ? creditor.name : "Ngân hàng";

  return (
    <div>
      <div className="bg-gradient-to-br from-rose-600 to-rose-800 px-6 pt-6 pb-5 text-white">
        <p className="text-xs font-extrabold tracking-wider uppercase opacity-90">
          Không đủ tiền thanh toán • {tile.name}
        </p>
        <h2 id="game-modal-title" className="mt-1 font-display text-2xl font-extrabold">
          Bán tài sản hoặc Phá sản
        </h2>
        <p className="mt-1 text-xs font-bold text-rose-100">
          {debtor.name} cần trả {formatMoney(amountOwed)} cho {creditorLabel}
        </p>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {/* Cash vs Debt Summary */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-border bg-surface-soft p-3 text-center">
          <div>
            <p className="text-[10px] font-bold text-ink-muted">Phải trả</p>
            <p className="font-display text-base font-extrabold text-rose-700 tabular-nums">
              {formatMoney(amountOwed)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-ink-muted">Hiện có</p>
            <p className="font-display text-base font-extrabold text-ink tabular-nums">
              {formatMoney(debtor.money)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-ink-muted">Còn thiếu</p>
            <p
              className={`font-display text-base font-extrabold tabular-nums ${
                canPayNow ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {formatMoney(shortfall)}
            </p>
          </div>
        </div>

        {/* Sellable Assets List */}
        {ownedAssets.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-extrabold tracking-wide text-ink-muted uppercase">
              Tài sản có thể bán ({ownedAssets.length})
            </p>
            <ul className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {ownedAssets.map((asset) => {
                const sysPrice = calculateSystemSellPrice(asset);
                const playerPrice = calculatePlayerSellPrice(asset);
                const eligibleBuyers = potentialBuyers.filter(
                  (b) => b.money >= playerPrice,
                );
                const barColor = asset.group
                  ? PROPERTY_GROUP_COLORS[asset.group].bar
                  : "#475569";

                return (
                  <li
                    key={asset.id}
                    className="rounded-xl border-2 border-border bg-white p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: barColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-ink">
                            {asset.name}
                          </p>
                          <p className="text-[10px] font-semibold text-ink-muted">
                            {asset.houses === 5
                              ? "Khách sạn"
                              : asset.houses
                                ? `${asset.houses} nhà`
                                : "Đất / Trạm"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSellToSystem(asset)}
                        className="shrink-0 cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                      >
                        Bán hệ thống +{formatMoney(sysPrice)}
                      </button>
                    </div>

                    {eligibleBuyers.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-1.5">
                        <span className="text-[10px] font-bold text-ink-muted">
                          Bán người chơi (+{formatMoney(playerPrice)}):
                        </span>
                        {eligibleBuyers.map((buyer) => (
                          <button
                            key={buyer.id}
                            type="button"
                            onClick={() => onSellToPlayer(asset, buyer)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: buyer.color }}
                              aria-hidden="true"
                            />
                            {buyer.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="rounded-xl border-2 border-rose-200 bg-rose-50 p-3 text-center text-xs font-extrabold text-rose-900">
            Bạn không còn nhà hoặc tài sản nào để bán!
          </p>
        )}

        {/* Resolution Buttons */}
        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          {canPayNow && (
            <button
              type="button"
              onClick={onPayDebt}
              className="clay-btn flex min-h-12 flex-[1.5] cursor-pointer items-center justify-center gap-1.5 border-emerald-700 bg-brand px-4 text-sm text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <CheckIcon className="h-4 w-4" />
              Thanh toán ({formatMoney(amountOwed)})
            </button>
          )}
          <button
            type="button"
            onClick={onDeclareBankrupt}
            className="clay-btn min-h-12 flex-1 cursor-pointer border-rose-800 bg-rose-600 px-4 text-sm text-white shadow-[0_4px_0_#9f1239] hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
          >
            Phá sản (Thua)
          </button>
        </div>
      </div>
    </div>
  );
}

function PlayerDetailContent({
  player,
  board,
  isCurrentTurn,
  onClose,
}: {
  player: Player;
  board: BoardTile[];
  isCurrentTurn: boolean;
  onClose: () => void;
}) {
  const ownedTiles = board.filter((t) => t.ownerId === player.id);
  const currentTile = board[player.position];
  const totalHouses = ownedTiles.reduce(
    (sum, t) => sum + ((t.houses ?? 0) < 5 ? (t.houses ?? 0) : 0),
    0,
  );
  const totalHotels = ownedTiles.filter((t) => t.houses === 5).length;

  return (
    <div>
      {/* Header tinted with player's color */}
      <div
        className="px-5 pt-5 pb-4 text-white sm:px-6"
        style={{ backgroundColor: player.color }}
      >
        <div className="flex items-center gap-3 pr-9">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white/80 bg-black/15 shadow-sm">
            <PlayerAvatarIcon avatar={player.avatar} className="h-8 w-8" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2
                id="game-modal-title"
                className="truncate font-display text-2xl leading-tight font-extrabold"
              >
                {player.name}
              </h2>
              {isCurrentTurn && !player.isBankrupt && (
                <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase">
                  Lượt hiện tại
                </span>
              )}
              {player.inJail && !player.isBankrupt && (
                <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-extrabold">
                  Trong tù
                </span>
              )}
              {player.isBankrupt && (
                <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-extrabold">
                  Phá sản
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-bold text-white/90">
              Vị trí: {currentTile?.name ?? "Khởi Hành"} • {ownedTiles.length} tài sản ({totalHouses} nhà, {totalHotels} khách sạn)
            </p>
          </div>
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-sm font-extrabold">
          <CoinsIcon className="h-4 w-4 text-amber-300" />
          Tiền mặt: {formatMoney(player.money)}
        </div>
      </div>

      {/* Owned Asset Cards */}
      <div className="space-y-3 p-4 sm:p-5">
        {ownedTiles.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-border bg-surface-soft px-4 py-6 text-center text-sm font-bold text-ink-muted">
            Người chơi này chưa sở hữu nhà, khách sạn hay trạm ga nào.
          </p>
        ) : (
          <ul
            aria-label={`Danh sách tài sản của ${player.name}`}
            className="max-h-80 space-y-2.5 overflow-y-auto pr-1"
          >
            {ownedTiles.map((tile) => {
              const groupMeta = tile.group
                ? PROPERTY_GROUP_COLORS[tile.group]
                : {
                    bar: tile.type === "RAILROAD" ? "#334155" : "#6D28D9",
                    label: tile.type === "RAILROAD" ? "Trạm Ga" : "Tiện Ích",
                  };
              const houses = tile.houses ?? 0;
              const isHotel = tile.type === "PROPERTY" && houses >= 5;
              const invested =
                (tile.price ?? 0) + houses * (tile.houseCost ?? 0);
              const { rent, isMonopolySet } = calculateTileRent(board, tile);
              const canTakeover = tile.type === "PROPERTY" && houses < 5;
              const takeoverPrice = canTakeover
                ? calculateTakeoverPrice(tile)
                : null;
              const sysSell = calculateSystemSellPrice(tile);
              const playerSell = calculatePlayerSellPrice(tile);

              return (
                <li
                  key={tile.id}
                  className={`overflow-hidden rounded-2xl border-2 bg-white ${
                    isMonopolySet
                      ? "border-amber-400 shadow-[0_2px_8px_rgba(245,158,11,0.22)]"
                      : "border-border"
                  }`}
                >
                  {/* Card Top Bar */}
                  <div
                    className="flex items-center justify-between gap-2 px-3 py-1.5 text-white"
                    style={{ backgroundColor: groupMeta.bar }}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      {tile.type === "RAILROAD" ? (
                        <TrainIcon className="h-3.5 w-3.5 shrink-0" />
                      ) : tile.type === "UTILITY" ? (
                        <BoltIcon className="h-3.5 w-3.5 shrink-0" />
                      ) : isHotel ? (
                        <Hotel3DIcon
                          ownerColor={player.color}
                          className="h-4 w-4 shrink-0"
                        />
                      ) : (
                        <House3DIcon
                          ownerColor={player.color}
                          starter={houses === 0}
                          className="h-4 w-4 shrink-0"
                        />
                      )}
                      <span className="truncate text-xs font-extrabold">
                        {tile.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-bold">
                        {groupMeta.label}
                      </span>
                      {isMonopolySet && (
                        <span className="rounded bg-amber-300 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                          ×1.5
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Financial Details */}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink-muted">Hiện trạng</dt>
                      <dd className="font-extrabold text-ink">
                        {tile.type === "PROPERTY"
                          ? isHotel
                            ? "Khách sạn"
                            : houses === 0
                              ? "Đất (cơ bản)"
                              : `${houses} nhà`
                          : tile.type === "RAILROAD"
                            ? "Trạm ga"
                            : "Tiện ích"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink-muted">Giá thuê</dt>
                      <dd className="font-extrabold text-rose-700 tabular-nums">
                        {formatMoney(rent)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink-muted">Giá trị hiện tại</dt>
                      <dd className="font-extrabold text-ink tabular-nums">
                        {formatMoney(invested)}
                        {houses > 0 && tile.price ? (
                          <span className="ml-1 text-[10px] font-semibold text-slate-400">
                            (gốc {formatMoney(tile.price)})
                          </span>
                        ) : null}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="font-semibold text-ink-muted">Mua lại</dt>
                      <dd className="font-extrabold text-amber-800 tabular-nums">
                        {takeoverPrice !== null
                          ? formatMoney(takeoverPrice)
                          : "Khóa"}
                      </dd>
                    </div>
                    <div className="col-span-2 flex items-center justify-between border-t border-slate-100 pt-1.5">
                      <dt className="font-semibold text-ink-muted">
                        Giá bán (Hệ thống / Người chơi)
                      </dt>
                      <dd className="font-extrabold text-emerald-700 tabular-nums">
                        {formatMoney(sysSell)} / {formatMoney(playerSell)}
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={onClose}
          className="clay-btn min-h-11 w-full cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          Đóng
        </button>
      </div>
    </div>
  );
}

function MatchLogsContent({
  logs,
  onClose,
}: {
  logs: GameLog[];
  onClose: () => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-3 bg-emerald-700 px-6 pt-5 pb-4 text-white">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <LogIcon className="h-5 w-5" />
        </span>
        <div className="pr-8">
          <h2 id="game-modal-title" className="font-display text-2xl font-extrabold">
            Nhật ký ván đấu
          </h2>
          <p className="text-xs font-bold text-emerald-100">
            {logs.length} sự kiện gần nhất
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <ul
          aria-label="Danh sách nhật ký ván đấu"
          className="max-h-80 space-y-2.5 overflow-y-auto pr-1"
        >
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-surface-soft px-3 py-2 text-xs leading-relaxed font-semibold text-ink sm:text-sm"
            >
              <span className="shrink-0 font-mono text-[11px] font-bold text-slate-400">
                {log.time}
              </span>
              <span
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: log.actorColor }}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <strong className="font-extrabold">{log.actorName}</strong>{" "}
                {log.message}
              </span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="clay-btn mt-4 min-h-11 w-full cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          Đóng nhật ký
        </button>
      </div>
    </div>
  );
}
