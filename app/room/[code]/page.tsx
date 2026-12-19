"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { RoomClient } from "@/components/RoomClient";

function RoomPageInner() {
  const params = useParams<{ code: string }>();
  const code = typeof params?.code === "string" ? params.code : "";
  return <RoomClient rawCode={code} />;
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-surface px-4">
          <div className="rounded-3xl border-2 border-slate-200 bg-white px-6 py-5 text-sm font-bold text-ink shadow-sm">
            Đang tải phòng chơi...
          </div>
        </main>
      }
    >
      <RoomPageInner />
    </Suspense>
  );
}
