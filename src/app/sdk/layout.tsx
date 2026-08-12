import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";

export default function SdkLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen px-4 py-5 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link className="font-display text-2xl tracking-[-0.04em]" href="/">Mapper</Link>
            <span className="hidden h-5 border-l sm:block" />
            <Link className="text-sm font-semibold text-muted hover:text-accent" href="/sdk">SDK de thèmes</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link className="rounded-xl px-3 py-2 text-xs font-semibold text-muted hover:bg-surface hover:text-accent" href="/sdk/editor">Éditeur</Link>
            <a className="rounded-xl px-3 py-2 text-xs font-semibold text-muted hover:bg-surface hover:text-accent" href="/map-theme.schema.json">Schéma JSON</a>
            <ThemeToggle initialTheme="SYSTEM" />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
