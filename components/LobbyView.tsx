"use client";

import { useState } from "react";
import { PAWN_COLORS, type Player, type PlayerAvatarId } from "@/lib/mockGame";
import { PlayerAvatarIcon } from "./BoardArtwork";
import {
  ArrowRightIcon,
  CheckIcon,
  CrownIcon,
  DiceIcon,
  EyeIcon,
  PlusIcon,
  UsersIcon,
} from "./Icons";

export interface LobbyJoinPayload {
  spectator?: boolean;
  playerName?: string;
  color?: string;
  colorName?: string;
  avatar?: PlayerAvatarId;
  roomCode?: string;
}

interface LobbyViewProps {
  players: Player[];
  roomCode: string;
  onEnterGame: (options?: LobbyJoinPayload) => void;
}

export function LobbyView({
  players,
  roomCode,
  onEnterGame,
}: LobbyViewProps) {
  const [playerName, setPlayerName] = useState(players[0]?.name ?? "Minh Anh");
  const [selectedColor, setSelectedColor] = useState<string>(
    players[0]?.color ?? PAWN_COLORS[0].hex,
  );
  const [joinCode, setJoinCode] = useState(roomCode);
  const [nameError, setNameError] = useState("");
  const [codeError, setCodeError] = useState("");

  const activeColorMeta =
    PAWN_COLORS.find((c) => c.hex === selectedColor) ?? PAWN_COLORS[0];

  function validateName(): boolean {
    if (playerName.trim().length < 2) {
      setNameError("Vui lòng nhập tên hiển thị từ 2 ký tự trở lên.");
      return false;
    }
    setNameError("");
    return true;
  }

  function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!validateName()) return;
    onEnterGame({
      spectator: false,
      playerName: playerName.trim(),
      color: activeColorMeta.hex,
      colorName: activeColorMeta.name,
      avatar: activeColorMeta.avatar,
      roomCode,
    });
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!validateName()) return;
    if (joinCode.trim().length < 4) {
      setCodeError("Mã phòng cần ít nhất 4 ký tự (ví dụ: TYPHU-88).");
      return;
    }
    setCodeError("");
    onEnterGame({
      spectator: false,
      playerName: playerName.trim(),
      color: activeColorMeta.hex,
      colorName: activeColorMeta.name,
      avatar: activeColorMeta.avatar,
      roomCode: joinCode.trim().toUpperCase(),
    });
  }

  return (
    <section
      aria-label="Sảnh chờ Cờ Tỷ Phú"
      className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10"
    >
      {/* Hero Title */}
      <div className="mb-6 flex flex-col items-center text-center sm:mb-8">
        <span className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
          <DiceIcon className="h-4 w-4 text-emerald-600" />
          Casual Board Game • Tối đa 5 người chơi
        </span>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Cờ Tỷ Phú{" "}
          <span className="text-brand">Việt Nam</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm font-medium text-ink-muted sm:text-base">
          Không cần đăng nhập — chọn tên, màu quân cờ và tạo phòng để cùng bạn
          bè tranh tài trên bàn cờ 40 ô sống động.
        </p>
      </div>

      {/* Main 2-column Lobby Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Player Setup + Create / Join */}
        <div className="clay-card p-5 sm:p-7 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Hồ sơ người chơi
              </h2>
              <p className="text-xs font-semibold text-ink-muted">
                Định danh tự động bằng mã phiên cục bộ (không cần tài khoản)
              </p>
            </div>
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white shadow-md"
              style={{ backgroundColor: activeColorMeta.hex }}
              aria-hidden="true"
            >
              <PlayerAvatarIcon avatar={activeColorMeta.avatar} className="h-8 w-8" />
            </div>
          </div>

          <form onSubmit={handleCreateRoom} className="space-y-5" noValidate>
            {/* Player Name */}
            <div>
              <label
                htmlFor="lobby-player-name"
                className="mb-1.5 block text-sm font-bold text-ink"
              >
                Tên hiển thị của bạn
              </label>
              <input
                id="lobby-player-name"
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => {
                  setPlayerName(e.target.value);
                  if (nameError) setNameError("");
                }}
                placeholder="Nhập biệt danh (vd: Tỷ Phú 99)"
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "lobby-name-error" : "lobby-name-help"}
                className="w-full min-h-12 rounded-xl border-2 border-border bg-surface-soft px-4 text-base font-bold text-ink placeholder:font-medium placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              />
              {nameError ? (
                <p
                  id="lobby-name-error"
                  role="alert"
                  className="mt-1.5 text-xs font-bold text-rose"
                >
                  {nameError}
                </p>
              ) : (
                <p id="lobby-name-help" className="mt-1.5 text-xs font-medium text-ink-muted">
                  Hiển thị trên bảng xếp hạng và nhật ký ván đấu.
                </p>
              )}
            </div>

            {/* Pawn Character & Color Picker */}
            <fieldset>
              <legend className="mb-2 text-sm font-bold text-ink">
                Chọn nhân vật & màu cờ:{" "}
                <span style={{ color: activeColorMeta.hex }}>
                  {activeColorMeta.mascotName} ({activeColorMeta.name})
                </span>
              </legend>
              <div
                role="radiogroup"
                aria-label="Nhân vật và màu quân cờ"
                className="grid grid-cols-5 gap-2.5 sm:gap-3"
              >
                {PAWN_COLORS.map((color) => {
                  const isSelected = selectedColor === color.hex;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Chọn nhân vật ${color.mascotName} màu ${color.name}`}
                      onClick={() => setSelectedColor(color.hex)}
                      className={`group relative flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                        isSelected
                          ? "scale-[1.03] border-ink bg-white shadow-[0_4px_0_#0f172a]"
                          : "border-border bg-surface-soft hover:border-slate-400 hover:bg-white"
                      }`}
                    >
                      <span
                        className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-sm"
                        style={{ backgroundColor: color.hex }}
                      >
                        <PlayerAvatarIcon avatar={color.avatar} className="h-6 w-6" />
                        {isSelected && (
                          <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white">
                            <CheckIcon className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </span>
                      <span className="hidden text-[11px] font-bold text-ink sm:block">
                        {color.mascotName.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Primary Action: Create Room */}
            <div className="pt-1">
              <button
                type="submit"
                className="clay-btn flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 border-emerald-700 bg-brand px-5 py-3 text-base text-white shadow-[0_5px_0_#047857] hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <PlusIcon className="h-5 w-5" />
                Tạo phòng mới
              </button>
            </div>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-0.5 flex-1 rounded-full bg-border/80" />
            <span className="text-xs font-extrabold tracking-wider text-ink-muted uppercase">
              hoặc vào phòng có sẵn
            </span>
            <div className="h-0.5 flex-1 rounded-full bg-border/80" />
          </div>

          {/* Secondary Action: Join Room */}
          <form onSubmit={handleJoinRoom} className="space-y-2" noValidate>
            <label
              htmlFor="lobby-room-code"
              className="block text-sm font-bold text-ink"
            >
              Mã phòng
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="lobby-room-code"
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                  if (codeError) setCodeError("");
                }}
                placeholder="VD: TYPHU-88"
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? "lobby-code-error" : undefined}
                className="min-h-12 flex-1 rounded-xl border-2 border-border bg-surface-soft px-4 font-display text-lg font-bold tracking-widest text-ink uppercase placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
              />
              <button
                type="submit"
                className="clay-btn flex min-h-12 cursor-pointer items-center justify-center gap-2 border-amber-700 bg-accent px-6 py-3 text-base text-slate-950 shadow-[0_5px_0_#b45309] hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
              >
                Vào phòng
                <ArrowRightIcon className="h-5 w-5" />
              </button>
            </div>
            {codeError && (
              <p
                id="lobby-code-error"
                role="alert"
                className="text-xs font-bold text-rose"
              >
                {codeError}
              </p>
            )}
          </form>
        </div>

        {/* Right: Waiting Room Preview (5 slots) */}
        <div className="clay-card flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Phòng #{roomCode}
                  </h2>
                  <p className="text-xs font-bold text-emerald-700">
                    WAITING • 5/5 chỗ đã sẵn sàng
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">
                Đang chờ
              </span>
            </div>

            {/* 5 Player Slots */}
            <ul className="space-y-2.5" aria-label="Danh sách 5 người chơi trong sảnh">
              {players.map((player, index) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border-2 border-border/80 bg-surface-soft px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: player.color }}
                      aria-hidden="true"
                    >
                      <PlayerAvatarIcon avatar={player.avatar} className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink">
                        {index === 0 ? playerName || player.name : player.name}
                      </p>
                      <p className="text-xs font-semibold text-ink-muted">
                        {player.colorName}
                      </p>
                    </div>
                  </div>
                  {index === 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                      <CrownIcon className="h-3.5 w-3.5" />
                      Chủ phòng
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                      <CheckIcon className="h-3 w-3" />
                      Sẵn sàng
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Spectator Policy Box + Quick Watch */}
          <div className="mt-5 rounded-2xl border-2 border-sky-200 bg-sky-50/90 p-3.5">
            <div className="flex items-start gap-2.5">
              <EyeIcon className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
              <div className="text-xs leading-relaxed font-semibold text-sky-950">
                <p className="font-extrabold">Chế độ Khán giả (Spectator)</p>
                <p className="mt-0.5 text-sky-900">
                  Khi phòng đạt 5 người hoặc đã chuyển sang{" "}
                  <span className="font-extrabold">PLAYING</span>, người vào sau
                  sẽ tự động xem trực tiếp ván đấu.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onEnterGame({ spectator: true })}
              className="mt-3 flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-sky-300 bg-white px-3 py-2 text-xs font-extrabold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <EyeIcon className="h-4 w-4" />
              Xem thử bàn đấu với tư cách Khán giả
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
