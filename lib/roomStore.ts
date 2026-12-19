"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  createWaitingRoomState,
  generateRoomCode,
  normalizeRoomCode,
  type GameState,
  type RoomPlayerProfile,
  type RoomStatus,
} from "./mockGame";

const PLAYER_ID_KEY = "co_ty_phu_player_id";
const PLAYER_NAME_KEY = "co_ty_phu_player_name";

export interface RoomRow {
  code: string;
  host_id: string;
  status: RoomStatus;
  state: GameState;
  version: number;
  updated_at: string;
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function getClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return cachedClient;
}

export function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const created =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `p-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(PLAYER_ID_KEY, created);
  return created;
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(PLAYER_NAME_KEY) ?? "";
}

export function savePlayerName(name: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 20));
}

export async function createRoom(
  host: RoomPlayerProfile,
): Promise<{ row: RoomRow } | { error: string }> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Chưa cấu hình Supabase (.env.local). Hãy thêm URL + ANON KEY hoặc dùng chế độ Chơi thử offline.",
    };
  }
  const supabase = getClient();

  for (let attempt = 0; attempt < 3; attempt++) {
    const code = generateRoomCode(6);
    const state = createWaitingRoomState(code, host);
    const { data, error } = await supabase
      .from("rooms")
      .insert({
        code,
        host_id: host.id,
        status: state.status,
        state,
        version: 1,
      })
      .select()
      .single<RoomRow>();

    if (!error && data) {
      return { row: data };
    }
    // Retry on rare primary-key collision (23505)
    if (error?.code !== "23505") {
      return {
        error: error?.message ?? "Không thể tạo phòng. Kiểm tra bảng rooms trên Supabase.",
      };
    }
  }

  return { error: "Không tạo được mã phòng mới, vui lòng thử lại." };
}

export async function fetchRoom(
  rawCode: string,
): Promise<{ row: RoomRow | null; error?: string }> {
  if (!isSupabaseConfigured()) {
    return {
      row: null,
      error: "Chưa cấu hình Supabase trên môi trường này.",
    };
  }
  const code = normalizeRoomCode(rawCode);
  if (!code) return { row: null };

  const supabase = getClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle<RoomRow>();

  if (error) {
    return { row: null, error: error.message };
  }
  return { row: data ?? null };
}

export async function updateRoomState(
  code: string,
  nextState: GameState,
  expectedVersion?: number,
): Promise<{ row: RoomRow | null; conflict?: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { row: null, error: "Chưa cấu hình Supabase." };
  }
  const supabase = getClient();
  const normalized = normalizeRoomCode(code);

  let query = supabase
    .from("rooms")
    .update({
      host_id: nextState.hostId,
      status: nextState.status,
      state: nextState,
      version: (expectedVersion ?? 1) + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("code", normalized);

  if (expectedVersion !== undefined) {
    query = query.eq("version", expectedVersion);
  }

  const { data, error } = await query.select().maybeSingle<RoomRow>();
  if (error) {
    return { row: null, error: error.message };
  }
  if (!data && expectedVersion !== undefined) {
    return { row: null, conflict: true };
  }
  return { row: data ?? null };
}

/**
 * Optimistic read-modify-write helper so simultaneous joins/edits never overwrite each other.
 */
export async function mutateRoomWithRetry<TReason extends string>(
  code: string,
  mutator: (
    state: GameState,
  ) => { ok: true; state: GameState } | { ok: false; reason: TReason },
): Promise<
  | { ok: true; row: RoomRow }
  | { ok: false; reason?: TReason; error: string }
> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const fetched = await fetchRoom(code);
    if (fetched.error) return { ok: false, error: fetched.error };
    if (!fetched.row) return { ok: false, error: "Phòng không tồn tại." };

    const result = mutator(fetched.row.state);
    if (!result.ok) {
      return { ok: false, reason: result.reason, error: result.reason };
    }

    const updated = await updateRoomState(
      code,
      result.state,
      fetched.row.version,
    );
    if (updated.error) return { ok: false, error: updated.error };
    if (updated.row) return { ok: true, row: updated.row };
    // Version conflict -> retry once with fresher state
  }

  return {
    ok: false,
    error: "Phòng vừa có người cập nhật cùng lúc, vui lòng bấm lại.",
  };
}

export function subscribeRoom(
  rawCode: string,
  onRow: (row: RoomRow) => void,
): () => void {
  if (!isSupabaseConfigured()) return () => {};
  const code = normalizeRoomCode(rawCode);
  const supabase = getClient();

  const channel = supabase
    .channel(`room:${code}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "rooms",
        filter: `code=eq.${code}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === "object") {
          onRow(payload.new as RoomRow);
        }
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
