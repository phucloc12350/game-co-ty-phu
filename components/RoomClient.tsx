"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  joinOrUpdateWaitingRoom,
  leaveActiveGame,
  leaveWaitingRoom,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  normalizeRoomCode,
  PAWN_COLORS,
  startWaitingRoom,
  type GameState,
} from "@/lib/mockGame";
import {
  fetchRoom,
  getOrCreatePlayerId,
  getSavedPlayerName,
  isSupabaseConfigured,
  mutateRoomWithRetry,
  savePlayerName,
  subscribeRoom,
  updateRoomState,
  type RoomRow,
} from "@/lib/roomStore";
import { PlayerAvatarIcon } from "./BoardArtwork";
import {
  ArrowRightIcon,
  CheckIcon,
  CrownIcon,
  DiceIcon,
  EyeIcon,
  LockIcon,
  UsersIcon,
} from "./Icons";
import { MonopolyApp } from "./MonopolyApp";

export function RoomClient({ rawCode }: { rawCode: string }) {
  const router = useRouter();
  const code = normalizeRoomCode(rawCode);

  const supabaseReady = isSupabaseConfigured();

  const [playerId, setPlayerId] = useState("");
  const [room, setRoom] = useState<RoomRow | null>(null);
  const [loading, setLoading] = useState(supabaseReady);
  const [loadError, setLoadError] = useState(
    supabaseReady
      ? ""
      : "Chưa cấu hình biến môi trường Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
  );

  // Waiting room form state
  const [nameInput, setNameInput] = useState("");
  const [selectedColor, setSelectedColor] = useState<string>(PAWN_COLORS[0].hex);
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const roomVersionRef = useRef<number>(1);

  useEffect(() => {
    const id = getOrCreatePlayerId();
    const savedName = getSavedPlayerName();
    const initTimer = window.setTimeout(() => {
      setPlayerId(id);
      if (savedName) setNameInput((prev) => prev || savedName);
    }, 0);

    if (!supabaseReady) {
      return () => window.clearTimeout(initTimer);
    }

    let active = true;
    void fetchRoom(code).then(({ row, error }) => {
      if (!active) return;
      if (error) {
        setLoadError(error);
      } else if (row) {
        roomVersionRef.current = row.version;
        setRoom(row);
        const me = row.state.players.find((p) => p.id === id);
        if (me) {
          setNameInput(me.name);
          setSelectedColor(me.color);
        } else {
          const taken = new Set(row.state.players.map((p) => p.color));
          const firstFree = PAWN_COLORS.find((c) => !taken.has(c.hex));
          if (firstFree) setSelectedColor(firstFree.hex);
        }
      }
      setLoading(false);
    });

    const unsubscribe = subscribeRoom(code, (incoming) => {
      if (!active) return;
      roomVersionRef.current = incoming.version;
      setRoom(incoming);
    });

    return () => {
      active = false;
      window.clearTimeout(initTimer);
      unsubscribe();
    };
  }, [code, supabaseReady]);

  async function handleSyncGameState(nextState: GameState) {
    if (!room) return;
    const res = await updateRoomState(
      code,
      nextState,
      roomVersionRef.current,
    );
    if (res.row) {
      roomVersionRef.current = res.row.version;
      setRoom(res.row);
    } else if (res.conflict) {
      // Pull latest row if another update raced
      const latest = await fetchRoom(code);
      if (latest.row) {
        roomVersionRef.current = latest.row.version;
        setRoom(latest.row);
      }
    }
  }

  async function handleJoinOrUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!room || !playerId) return;
    setActionError("");

    const cleanName = nameInput.trim();
    if (cleanName.length < 2) {
      setActionError("Vui lòng nhập tên hiển thị từ 2 ký tự trở lên.");
      return;
    }
    const colorMeta =
      PAWN_COLORS.find((c) => c.hex === selectedColor) ?? PAWN_COLORS[0];

    savePlayerName(cleanName);
    setSubmitting(true);
    const res = await mutateRoomWithRetry(code, (state) =>
      joinOrUpdateWaitingRoom(state, {
        id: playerId,
        name: cleanName,
        color: colorMeta.hex,
        colorName: colorMeta.name,
        avatar: colorMeta.avatar,
      }),
    );
    setSubmitting(false);

    if (!res.ok) {
      const msgMap: Record<string, string> = {
        COLOR_TAKEN: "Màu nhân vật này vừa có người chọn, hãy chọn màu khác.",
        FULL: "Phòng đã đủ 5/5 người chơi.",
        NOT_WAITING: "Ván đấu đã bắt đầu — bạn đang ở chế độ Khán giả.",
        INVALID_NAME: "Tên hiển thị cần ít nhất 2 ký tự.",
      };
      setActionError((res.reason && msgMap[res.reason]) || res.error);
      return;
    }
    roomVersionRef.current = res.row.version;
    setRoom(res.row);
  }

  async function handleLeaveRoom() {
    if (!room || !playerId) return;
    setSubmitting(true);
    const res = await mutateRoomWithRetry(code, (state) => ({
      ok: true,
      state: leaveWaitingRoom(state, playerId),
    }));
    setSubmitting(false);
    if (res.ok) {
      roomVersionRef.current = res.row.version;
      setRoom(res.row);
    }
    router.push("/");
  }

  async function handleLeaveActiveGame() {
    if (!room || !playerId) return;
    await mutateRoomWithRetry(code, (state) => ({
      ok: true,
      state: leaveActiveGame(state, playerId),
    }));
    router.push("/");
  }

  async function handleStartGame() {
    if (!room || !playerId) return;
    setActionError("");
    setSubmitting(true);
    const res = await mutateRoomWithRetry(code, (state) =>
      startWaitingRoom(state, playerId),
    );
    setSubmitting(false);

    if (!res.ok) {
      const msgMap: Record<string, string> = {
        NOT_HOST: "Chỉ chủ phòng mới có quyền bắt đầu ván đấu.",
        NOT_ENOUGH_PLAYERS: `Cần ít nhất ${MIN_PLAYERS_TO_START} người chơi để bắt đầu.`,
        NOT_WAITING: "Phòng đã bắt đầu trước đó.",
      };
      setActionError((res.reason && msgMap[res.reason]) || res.error);
      return;
    }
    roomVersionRef.current = res.row.version;
    setRoom(res.row);
  }

  async function handleCopyInvite() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
        <div className="clay-card flex items-center gap-3 px-6 py-4 text-sm font-extrabold text-ink">
          <DiceIcon className="h-5 w-5 animate-spin text-brand" />
          Đang tải phòng #{code}...
        </div>
      </main>
    );
  }

  if (loadError || !room) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
        <div className="clay-card max-w-md space-y-4 p-6 text-center">
          <h1 className="font-display text-2xl font-extrabold text-ink">
            Không tìm thấy phòng #{code}
          </h1>
          <p className="text-sm font-semibold text-ink-muted">
            {loadError ||
              "Mã phòng không tồn tại hoặc đã bị xóa. Hãy kiểm tra lại mã phòng hoặc tạo phòng mới."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/"
              className="clay-btn flex min-h-11 flex-1 items-center justify-center border-emerald-700 bg-brand px-4 text-sm text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600"
            >
              Về Sảnh tạo phòng
            </Link>
            <Link
              href="/demo"
              className="clay-btn flex min-h-11 flex-1 items-center justify-center border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100"
            >
              Chơi thử offline
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Once PLAYING or FINISHED -> render live synchronized board!
  if (room.state.status !== "WAITING") {
    return (
      <MonopolyApp
        mode="online"
        externalState={room.state}
        localPlayerId={playerId}
        onSyncState={handleSyncGameState}
        onLeaveToHome={() => router.push("/")}
        onLeaveActiveGame={handleLeaveActiveGame}
      />
    );
  }

  // WAITING ROOM UI
  const state = room.state;
  const me = state.players.find((p) => p.id === playerId);
  const isHost = state.hostId === playerId;
  const isFull = state.players.length >= MAX_PLAYERS;
  const takenColorsByOthers = new Set(
    state.players.filter((p) => p.id !== playerId).map((p) => p.color),
  );
  const activeColorMeta =
    PAWN_COLORS.find((c) => c.hex === selectedColor) ?? PAWN_COLORS[0];
  const canStart = isHost && state.players.length >= MIN_PLAYERS_TO_START;

  return (
    <main className="min-h-dvh bg-surface px-4 py-6 sm:px-6 lg:py-10">
      <section
        aria-label={`Phòng chờ ${code}`}
        className="mx-auto w-full max-w-5xl"
      >
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold tracking-wide text-emerald-700 uppercase">
              Phòng chờ trực tuyến • WAITING
            </p>
            <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Phòng <span className="text-brand">#{state.roomCode}</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="clay-btn inline-flex min-h-10 cursor-pointer items-center gap-1.5 border-amber-700 bg-accent px-4 text-xs text-slate-950 shadow-[0_3px_0_#b45309] hover:bg-amber-400 sm:text-sm"
            >
              {copied ? (
                <>
                  <CheckIcon className="h-4 w-4" />
                  Đã copy link mời!
                </>
              ) : (
                <>
                  <UsersIcon className="h-4 w-4" />
                  Copy link mời bạn bè
                </>
              )}
            </button>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-xl border-2 border-border bg-white px-3.5 text-xs font-extrabold text-ink hover:bg-surface-soft"
            >
              Sảnh chính
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Join or Edit Own Profile */}
          <div className="clay-card p-5 sm:p-7 lg:col-span-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  {me
                    ? "Hồ sơ của bạn trong phòng"
                    : isFull
                      ? "Phòng đã đủ 5/5 người"
                      : "Tham gia phòng chờ"}
                </h2>
                <p className="text-xs font-semibold text-ink-muted">
                  {me
                    ? "Bạn có thể đổi tên hoặc chuyển sang màu linh vật còn trống."
                    : isFull
                      ? "Khi chủ phòng bắt đầu, bạn sẽ tự động xem với tư cách Khán giả."
                      : "Chọn tên và 1 màu linh vật chưa có ai chọn để vào chỗ."}
                </p>
              </div>
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white shadow-md"
                style={{ backgroundColor: activeColorMeta.hex }}
                aria-hidden="true"
              >
                <PlayerAvatarIcon
                  avatar={activeColorMeta.avatar}
                  className="h-8 w-8"
                />
              </div>
            </div>

            {!me && isFull ? (
              <div className="flex items-start gap-3 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 text-sm font-semibold text-sky-950">
                <EyeIcon className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
                <p>
                  Danh sách người chơi đã đầy (5/5). Giữ trang này mở — ngay khi
                  chủ phòng bấm <strong>Bắt đầu ván đấu</strong>, bàn cờ trực
                  tiếp sẽ tự động mở ở chế độ Khán giả.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleJoinOrUpdate}
                className="space-y-5"
                noValidate
              >
                <div>
                  <label
                    htmlFor="room-player-name"
                    className="mb-1.5 block text-sm font-bold text-ink"
                  >
                    Tên hiển thị của bạn
                  </label>
                  <input
                    id="room-player-name"
                    type="text"
                    maxLength={20}
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (actionError) setActionError("");
                    }}
                    placeholder="Nhập biệt danh..."
                    className="w-full min-h-12 rounded-xl border-2 border-border bg-surface-soft px-4 text-base font-bold text-ink placeholder:font-medium placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  />
                </div>

                <fieldset>
                  <legend className="mb-2 text-sm font-bold text-ink">
                    Chọn nhân vật & màu cờ (không trùng nhau):{" "}
                    <span style={{ color: activeColorMeta.hex }}>
                      {activeColorMeta.mascotName}
                    </span>
                  </legend>
                  <div
                    role="radiogroup"
                    aria-label="Chọn linh vật còn trống"
                    className="grid grid-cols-5 gap-2.5 sm:gap-3"
                  >
                    {PAWN_COLORS.map((color) => {
                      const isTaken = takenColorsByOthers.has(color.hex);
                      const isSelected = selectedColor === color.hex && !isTaken;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          role="radio"
                          disabled={isTaken}
                          aria-checked={isSelected}
                          aria-label={`${color.mascotName} (${color.name})${isTaken ? " — đã có người chọn" : ""}`}
                          onClick={() => {
                            setSelectedColor(color.hex);
                            if (actionError) setActionError("");
                          }}
                          className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                            isTaken
                              ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-50"
                              : isSelected
                                ? "scale-[1.03] cursor-pointer border-ink bg-white shadow-[0_4px_0_#0f172a]"
                                : "cursor-pointer border-border bg-surface-soft hover:border-slate-400 hover:bg-white"
                          }`}
                        >
                          <span
                            className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: color.hex }}
                          >
                            <PlayerAvatarIcon
                              avatar={color.avatar}
                              className="h-6 w-6"
                            />
                            {isTaken ? (
                              <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-700 text-white ring-2 ring-white">
                                <LockIcon className="h-2.5 w-2.5" />
                              </span>
                            ) : isSelected ? (
                              <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white">
                                <CheckIcon className="h-2.5 w-2.5" />
                              </span>
                            ) : null}
                          </span>
                          <span className="hidden text-[10px] font-bold text-ink sm:block">
                            {isTaken ? "Đã chọn" : color.mascotName.split(" ")[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {actionError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
                  >
                    {actionError}
                  </p>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting || takenColorsByOthers.has(selectedColor)}
                    className="clay-btn flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 border-emerald-700 bg-brand px-5 text-sm text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
                  >
                    <CheckIcon className="h-4 w-4" />
                    {submitting
                      ? "Đang lưu..."
                      : me
                        ? "Cập nhật tên / màu"
                        : "Tham gia phòng"}
                  </button>

                  {me && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleLeaveRoom}
                      className="clay-btn min-h-12 cursor-pointer border-slate-300 bg-surface-soft px-4 text-sm text-ink shadow-[0_4px_0_#cbd5e1] hover:bg-slate-100"
                    >
                      Rời phòng
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Right: Live Player Roster (1..5) + Host Start Button */}
          <div className="clay-card flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <UsersIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-bold text-ink">
                      Người chơi ({state.players.length}/{MAX_PLAYERS})
                    </h2>
                    <p className="text-xs font-bold text-emerald-700">
                      Cập nhật trực tiếp theo thời gian thực
                    </p>
                  </div>
                </div>
              </div>

              <ul
                className="space-y-2.5"
                aria-label="Danh sách người chơi trong phòng chờ"
              >
                {state.players.map((player) => {
                  const isSlotHost = player.id === state.hostId;
                  const isMe = player.id === playerId;
                  return (
                    <li
                      key={player.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 ${
                        isMe
                          ? "border-brand bg-emerald-50/70"
                          : "border-border/80 bg-surface-soft"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: player.color }}
                          aria-hidden="true"
                        >
                          <PlayerAvatarIcon
                            avatar={player.avatar}
                            className="h-6 w-6"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink">
                            {player.name} {isMe ? "(Bạn)" : ""}
                          </p>
                          <p className="text-xs font-semibold text-ink-muted">
                            {player.colorName}
                          </p>
                        </div>
                      </div>
                      {isSlotHost ? (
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
                  );
                })}

                {/* Empty waiting slots */}
                {Array.from({
                  length: Math.max(0, MAX_PLAYERS - state.players.length),
                }).map((_, i) => (
                  <li
                    key={`empty-${i}`}
                    className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-border/80 bg-white/60 px-3.5 py-2.5 text-xs font-bold text-slate-400"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 text-slate-300">
                      +
                    </span>
                    Chỗ trống — gửi mã #{state.roomCode} cho bạn bè
                  </li>
                ))}
              </ul>
            </div>

            {/* Start Game Controls */}
            <div className="mt-5 border-t-2 border-border/60 pt-4">
              {isHost ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!canStart || submitting}
                    onClick={handleStartGame}
                    className="clay-btn flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 border-amber-700 bg-accent px-5 text-base text-slate-950 shadow-[0_5px_0_#b45309] hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Bắt đầu ván đấu ({state.players.length} người)
                    <ArrowRightIcon className="h-5 w-5" />
                  </button>
                  {state.players.length < MIN_PLAYERS_TO_START && (
                    <p className="text-center text-xs font-bold text-ink-muted">
                      Cần tối thiểu {MIN_PLAYERS_TO_START} người chơi để bắt đầu.
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-center text-xs font-extrabold text-emerald-900">
                  Đang chờ chủ phòng bấm Bắt đầu ván đấu...
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
