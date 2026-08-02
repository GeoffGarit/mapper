import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { listPublicMaps } from "@/lib/maps";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const maps = await listPublicMaps();

  return (
    <main className="min-h-screen px-4 py-5 sm:px-8 sm:py-8">
      <section className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link className="font-display text-2xl tracking-[-0.04em]" href="/">
            Mapper
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              className="text-xs font-semibold text-muted hover:text-accent sm:text-sm"
              href="/workspace"
            >
              Mon espace
            </Link>
            <ThemeToggle initialTheme="SYSTEM" />
          </div>
        </header>

        <div className="py-10 text-center sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Exploration libre
          </p>
          <h1 className="mt-4 font-display text-4xl tracking-[-0.05em] sm:text-6xl">
            Bibliothèque publique
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-muted">
            Des mondes rendus publics par leurs créateurs, consultables avec ou
            sans compte.
          </p>
        </div>

        {maps.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-surface/70 p-8 text-center text-sm text-muted sm:p-12">
            Aucune carte publique pour le moment.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {maps.map((map) => (
              <Link
                className="rounded-3xl border bg-surface/90 p-5 transition-all duration-300 ease-out will-change-transform hover:-translate-y-1 hover:border-accent hover:shadow-xl hover:shadow-black/10 sm:p-6"
                href={`/maps/${map.id}`}
                key={map.id}
              >
                <span className="text-xs uppercase tracking-wider text-accent">
                  Carte publique
                </span>
                <h2 className="mt-8 font-display text-2xl tracking-[-0.03em]">
                  {map.name}
                </h2>
                <p className="mt-3 line-clamp-3 min-h-16 text-sm leading-6 text-muted">
                  {map.description || "Aucune description."}
                </p>
                <p className="mt-6 text-xs text-muted">
                  Par @{map.creator.username}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
