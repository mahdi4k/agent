import type { Metadata } from "next";
import { Suspense } from "react";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Hub",
  description: "Personal Kanban, Calendar, and PDF Library",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <Suspense fallback={null}>
          <Nav />
        </Suspense>
        <main className="mx-auto max-w-6xl p-4">{children}</main>
      </body>
    </html>
  );
}