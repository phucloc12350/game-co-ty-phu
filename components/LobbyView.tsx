"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  normalizeRoomCode,
  PAWN_COLORS,
} from "@/lib/mockGame";
import {
  createRoom,
  getOrCreatePlayerId,
  getSavedPlayerName,
  isSupabaseConfigured,
  savePlayerName,
} from "@/lib/roomStore";
import { PlayerAvatarIcon } from "./BoardArtwork";
import {
  ArrowRightIcon,
  CheckIcon,
  DiceIcon,
  EyeIcon,
  PlusIcon,
  UsersIcon,
} from "./Icons";

export function LobbyView() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState("");
  const [selectedColor, setSelectedColor] = useState<string>(PAWN_COLORS[0].hex);
  const [joinCode, setJoinCode] = useState("");
  const [nameError, setNameError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [creating, setCreating] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    const saved = getSavedPlayerName();
    if (!saved) return;
    const timer = window.setTimeout(() => setPlayerName(saved), 0);
    return () => window.clearTimeout(timer);
  }, []);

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

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (!validateName()) return;

    const cleanName = playerName.trim();
    savePlayerName(cleanName);
    const playerId = getOrCreatePlayerId();

    setCreating(true);
    const result = await createRoom({
      id: playerId,
      name: cleanName,
      color: activeColorMeta.hex,
      colorName: activeColorMeta.name,
      avatar: activeColorMeta.avatar,
    });
    setCreating(false);

    if ("error" in result) {
      setSubmitError(result.error);
      return;
    }
    router.push(`/room/${result.row.code}`);
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    const cleaned = normalizeRoomCode(joinCode);
    if (cleaned.length < 4) {
      setCodeError("Mã phòng cần ít nhất 4 ký tự (ví dụ: K7P9M2).");
      return;
    }
    setCodeError("");
    if (playerName.trim().length >= 2) {
      savePlayerName(playerName.trim());
    }
    router.push(`/room/${cleaned}`);
  }

  return (
    <main className="min-h-dvh bg-surface px-4 py-6 sm:px-6 lg:py-10">
      <section
        aria-label="Sảnh Cờ Tỷ Phú"
        className="mx-auto w-full max-w-4xl"
      >
        {/* Hero Title */}
        <div className="mb-6 flex flex-col items-center text-center sm:mb-8">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
            <DiceIcon className="h-4 w-4 text-emerald-600" />
            Casual Board Game • Online 2–5 người chơi
          </span>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Cờ Tỷ Phú <span className="text-brand">Việt Nam</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-ink-muted sm:text-base">
            Không cần đăng nhập — tạo phòng mới, gửi mã cho bạn bè cùng vào
            phòng chờ (tối đa 5 người), người vào sau khi trận bắt đầu tự động
            thành Khán giả.
          </p>
        </div>

        {/* Missing Supabase Env Warning */}
        {!supabaseReady && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed font-semibold text-amber-950 sm:text-sm"
          >
            <p className="font-extrabold">
              Chưa kết nối Supabase (chế độ tạo phòng online đang tạm khóa)
            </p>
            <p className="mt-1">
              Thêm{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              và{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              vào biến môi trường (Vercel / <code>.env.local</code>) và chạy{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                supabase/schema.sql
              </code>
              . Bạn vẫn có thể thử ngay bàn cờ ở chế độ Demo bên dưới.
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Create Room */}
          <div className="clay-card p-5 sm:p-7 lg:col-span-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Tạo phòng mới
                </h2>
                <p className="text-xs font-semibold text-ink-muted">
                  Tự động tạo mã phòng riêng & định danh qua trình duyệt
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

            <form onSubmit={handleCreateRoom} className="space-y-5" noValidate>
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
                  aria-describedby={
                    nameError ? "lobby-name-error" : "lobby-name-help"
                  }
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
                  <p
                    id="lobby-name-help"
                    className="mt-1.5 text-xs font-medium text-ink-muted"
                  >
                    Bạn có thể đổi lại tên và linh vật trong phòng chờ trước khi
                    bắt đầu.
                  </p>
                )}
              </div>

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
                          <PlayerAvatarIcon
                            avatar={color.avatar}
                            className="h-6 w-6"
                          />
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

              {submitError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={creating || !supabaseReady}
                className="clay-btn flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 border-emerald-700 bg-brand px-5 py-3 text-base text-white shadow-[0_5px_0_#047857] hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <PlusIcon className="h-5 w-5" />
                {creating ? "Đang tạo phòng..." : "Tạo phòng mới"}
              </button>
            </form>
          </div>

          {/* Right: Join Room by Code + Rules & Offline Demo */}
          <div className="clay-card flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Vào phòng có sẵn
                  </h2>
                  <p className="text-xs font-semibold text-ink-muted">
                    Nhập mã phòng hoặc mở trực tiếp link mời
                  </p>
                </div>
              </div>

              <form onSubmit={handleJoinRoom} className="space-y-3" noValidate>
                <div>
                  <label
                    htmlFor="lobby-room-code"
                    className="mb-1.5 block text-sm font-bold text-ink"
                  >
                    Mã phòng
                  </label>
                  <input
                    id="lobby-room-code"
                    type="text"
                    maxLength={10}
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      if (codeError) setCodeError("");
                    }}
                    placeholder="VD: K7P9M2"
                    aria-invalid={Boolean(codeError)}
                    aria-describedby={codeError ? "lobby-code-error" : undefined}
                    className="min-h-12 w-full rounded-xl border-2 border-border bg-surface-soft px-4 font-display text-lg font-bold tracking-widest text-ink uppercase placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
                  />
                  {codeError && (
                    <p
                      id="lobby-code-error"
                      role="alert"
                      className="mt-1.5 text-xs font-bold text-rose"
                    >
                      {codeError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!supabaseReady}
                  className="clay-btn flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 border-amber-700 bg-accent px-5 py-3 text-base text-slate-950 shadow-[0_5px_0_#b45309] hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
                >
                  Vào phòng
                  <ArrowRightIcon className="h-5 w-5" />
                </button>
              </form>
            </div>

            {/* Spectator Policy & Offline Demo Link */}
            <div className="space-y-3">
              <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/90 p-3.5 text-xs leading-relaxed font-semibold text-sky-950">
                <div className="flex items-start gap-2">
                  <EyeIcon className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <div>
                    <p className="font-extrabold">Luật vào phòng & Khán giả</p>
                    <p className="mt-0.5 text-sky-900">
                      Phòng <strong>WAITING</strong> nhận tối đa 5 người (mỗi
                      người 1 màu riêng). Khi chủ phòng bắt đầu (
                      <strong>PLAYING</strong>) hoặc đủ 5/5, người vào sau tự
                      động xem trực tiếp với tư cách Khán giả.
                    </p>
                  </div>
                </div>
              </div>

              <Link
                href="/demo"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-border bg-surface-soft px-4 text-xs font-extrabold text-ink transition-colors hover:border-slate-400 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <DiceIcon className="h-4 w-4 text-brand" />
                Chơi thử offline (Demo 1 máy không cần Supabase)
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
