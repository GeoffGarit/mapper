import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { requireAdmin } from "@/lib/auth";

const navigation = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/users", label: "Utilisateurs" },
  { href: "/admin/maps", label: "Cartes" },
  { href: "/admin/road-presets", label: "Presets routiers" },
  { href: "/admin/map-themes", label: "Thèmes de carte" },
];

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();
  return (
    <main className="min-h-screen p-2 sm:p-8">
      <section className="mx-auto min-h-[calc(100vh-1rem)] max-w-7xl overflow-hidden rounded-2xl border bg-surface/90 shadow-xl backdrop-blur sm:min-h-[calc(100vh-4rem)] sm:rounded-[2rem]">
        <header className="border-b">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-5">
            <div>
              <Link
                className="font-display text-2xl tracking-[-0.04em]"
                href="/admin"
              >
                Mapper
              </Link>
              <p className="mt-1 text-xs text-muted">
                Administration · @{admin.username}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                className="text-sm font-semibold text-muted transition hover:text-accent"
                href="/workspace"
              >
                Retour à mon espace
              </Link>
              <ThemeToggle initialTheme={admin.theme} persist />
            </div>
          </div>
          <nav
            aria-label="Navigation administration"
            className="flex gap-1 overflow-x-auto border-t px-3 py-2 sm:px-7"
          >
            {navigation.map((item) => (
              <Link
                className="shrink-0 rounded-xl px-3 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-accent"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="p-4 sm:p-8">{children}</div>
      </section>
    </main>
  );
}
