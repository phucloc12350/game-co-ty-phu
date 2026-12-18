import type { Metadata } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-display",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Cờ Tỷ Phú — Casual Board Game",
  description:
    "Web game Cờ Tỷ Phú phong cách Casual Board Game hiện đại cho tối đa 5 người chơi và chế độ Khán giả.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${baloo.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-surface text-ink font-sans selection:bg-brand/20 selection:text-ink">
        {children}
      </body>
    </html>
  );
}
