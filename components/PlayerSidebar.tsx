"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatMoney,
  TURN_DURATION_SECONDS,
  type Player,
} from "@/lib/mockGame";
import { PlayerAvatarIcon } from "./BoardArtwork";
import { CoinsIcon, CrownIcon, EyeIcon, LockIcon } from "./Icons";

interface SpectatorBannerProps {
  roomCode: string;
  spectatorCount?: number;
  onExitSpectator?: () => void;
}

export function SpectatorBanner({
  roomCode,
  spectatorCount = 3,
  onExitSpectator,
}: SpectatorBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="spectator-banner-compact flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-950 via-indigo-950 to-slate-900 px-3.5 py-2 text-white shadow-[0_3px_0_#312e81]"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/25 text-violet-200 ring-2 ring-violet-400/40">
          <EyeIcon className="h-4 w-4" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold tracking-wide sm:text-base">
              Chế độ Khán giả (Chỉ xem)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
              LIVE • #{roomCode}
            </span>
          </div>
          <p className="hidden text-[11px] font-medium text-violet-200 sm:block">
            Phòng PLAYING đã khóa 5 người chơi • {spectatorCount} khán giả đang theo dõi.
          </p>
        </div>
      </div>

      {onExitSpectator && (
        <button
          type="button"
          onClick={onExitSpectator}
          className="min-h-8 cursor-pointer rounded-xl border border-violet-400/50 bg-white/10 px-3 py-1 text-xs font-extrabold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          Về góc nhìn Người chơi
        </button>
      )}
    </div>
  );
}

interface PlayerSeatCardProps {
  player: Player;
  isCurrentTurn: boolean;
  turnTimeLeft?: number;
  turnEpoch?: number;
  resetKey?: number;
  showTimer?: boolean;
  onInspect: (playerId: string) => void;
}

const TIMER_RING_RADIUS = 22;
const TIMER_RING_CIRCUMFERENCE = 2 * Math.PI * TIMER_RING_RADIUS;

/** Compact card-table seat showing avatar (with animated countdown ring), name, and cash. */
export function PlayerSeatCard({
  player,
  isCurrentTurn,
  turnTimeLeft = TURN_DURATION_SECONDS,
  turnEpoch = 0,
  resetKey = 0,
  showTimer = false,
  onInspect,
}: PlayerSeatCardProps) {
  const prevRef = useRef({ money: player.money, resetKey });
  const [deltaBurst, setDeltaBurst] = useState<{
    id: number;
    amount: number;
  } | null>(null);

  useEffect(() => {
    if (prevRef.current.resetKey !== resetKey) {
      prevRef.current = { money: player.money, resetKey };
      const clearId = window.setTimeout(() => setDeltaBurst(null), 0);
      return () => window.clearTimeout(clearId);
    }

    const diff = player.money - prevRef.current.money;
    prevRef.current = { money: player.money, resetKey };
    if (diff === 0) return;

    const showId = window.setTimeout(() => {
      setDeltaBurst({ id: Date.now(), amount: diff });
    }, 0);
    const hideId = window.setTimeout(() => {
      setDeltaBurst(null);
    }, 1300);

    return () => {
      window.clearTimeout(showId);
      window.clearTimeout(hideId);
    };
  }, [player.money, resetKey]);
  const timerActive = isCurrentTurn && showTimer && !player.isBankrupt;
  const progress = Math.max(
    0,
    Math.min(1, turnTimeLeft / TURN_DURATION_SECONDS),
  );
  const dashOffset = TIMER_RING_CIRCUMFERENCE * (1 - progress);
  const ringStroke =
    turnTimeLeft <= 5
      ? "#E11D48"
      : turnTimeLeft <= 8
        ? "#F59E0B"
        : "#059669";

  return (
    <button
      type="button"
      onClick={() => onInspect(player.id)}
      aria-current={isCurrentTurn ? "true" : undefined}
      aria-label={`Xem tài sản của ${player.name}, tiền hiện tại ${formatMoney(player.money)}${timerActive ? `, còn ${turnTimeLeft} giây` : ""}`}
      className={`player-seat group relative flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        isCurrentTurn
          ? turnTimeLeft <= 5 && timerActive
            ? "border-rose-500 bg-rose-50/90 shadow-[0_4px_0_#e11d48]"
            : "border-brand bg-emerald-50/95 shadow-[0_4px_0_#059669]"
          : player.isBankrupt
            ? "border-slate-200 bg-slate-100/85 opacity-70"
            : "border-border bg-white shadow-[0_3px_0_#d5cec0] hover:-translate-y-0.5 hover:border-slate-400"
      }`}
    >
      {/* Mascot Avatar with Circular Countdown Ring */}
      <span
        className="player-seat-avatar-wrap relative flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12"
        aria-hidden="true"
      >
        {timerActive && (
          <svg
            key={turnEpoch}
            viewBox="0 0 50 50"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="25"
              cy="25"
              r={TIMER_RING_RADIUS}
              fill="none"
              stroke="rgba(15,23,42,0.12)"
              strokeWidth="3.5"
            />
            <circle
              cx="25"
              cy="25"
              r={TIMER_RING_RADIUS}
              fill="none"
              stroke={ringStroke}
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeDasharray={TIMER_RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={
                turnTimeLeft === TURN_DURATION_SECONDS
                  ? ""
                  : "transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
              }
            />
          </svg>
        )}

        <span
          className="player-seat-avatar relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-sm sm:h-10 sm:w-10"
          style={{ backgroundColor: player.color }}
        >
          <PlayerAvatarIcon
            avatar={player.avatar}
            className="player-seat-avatar-icon h-5 w-5 sm:h-6 sm:w-6"
          />
          {isCurrentTurn && !timerActive && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950 ring-2 ring-white">
              <CrownIcon className="h-2.5 w-2.5" />
            </span>
          )}
          {timerActive && (
            <span
              className={`absolute -top-1 -right-1.5 rounded-full px-1 py-px font-display text-[9px] leading-none font-black text-white tabular-nums ring-2 ring-white ${
                turnTimeLeft <= 5
                  ? "animate-pulse bg-rose-600"
                  : turnTimeLeft <= 8
                    ? "bg-amber-600"
                    : "bg-emerald-700"
              }`}
            >
              {turnTimeLeft}s
            </span>
          )}
          {player.inJail && !player.isBankrupt && (
            <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-white ring-2 ring-white">
              <LockIcon className="h-2.5 w-2.5" />
            </span>
          )}
        </span>
      </span>

      {/* Name & Cash Only */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p
            className={`player-seat-name truncate text-xs font-extrabold sm:text-sm ${
              player.isBankrupt ? "text-slate-500 line-through" : "text-ink"
            }`}
          >
            {player.name}
          </p>
          {player.isBankrupt && (
            <span
              className={`shrink-0 rounded px-1 py-px text-[8.5px] font-extrabold ${
                player.hasLeft
                  ? "bg-slate-200 text-slate-700"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {player.hasLeft ? "Đã rời" : "Thua"}
            </span>
          )}
        </div>
        <div className="relative mt-0.5">
          {deltaBurst && (
            <span
              key={deltaBurst.id}
              role="status"
              aria-live="polite"
              className={`animate-money-float pointer-events-none absolute -top-4 left-0 z-30 inline-flex items-center rounded-full border px-1.5 py-px font-display text-[11px] leading-tight font-black whitespace-nowrap tabular-nums shadow-sm sm:text-xs ${
                deltaBurst.amount > 0
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-rose-300 bg-rose-50 text-rose-700"
              }`}
            >
              {deltaBurst.amount > 0 ? "+" : "-"}
              {formatMoney(Math.abs(deltaBurst.amount))}
            </span>
          )}
          <p className="player-seat-money inline-flex items-center gap-0.5 font-display text-sm leading-none font-extrabold text-amber-800 tabular-nums sm:gap-1 sm:text-base">
            <CoinsIcon className="h-3 w-3 shrink-0 text-amber-600 sm:h-3.5 sm:w-3.5" />
            <span className="truncate">{formatMoney(player.money)}</span>
          </p>
        </div>
      </div>
    </button>
  );
}
