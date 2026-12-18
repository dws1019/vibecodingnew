import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DemoBoard",
  description: "Next.js + shadcn/ui 게시판",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-muted/30">
        <Suspense fallback={<div className="h-14 border-b bg-background" />}>
          <SiteHeader />
        </Suspense>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          <Suspense
            fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" aria-label="불러오는 중" />}
          >
            {children}
          </Suspense>
        </main>
        <footer className="border-t py-6 text-center text-xs text-muted-foreground">
          DemoBoard · Next.js + shadcn/ui
        </footer>
      </body>
    </html>
  );
}
