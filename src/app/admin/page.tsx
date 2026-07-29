import Link from "next/link";

import { AdminMapCard } from "@/components/admin-map-card";
import { AdminUserCard } from "@/components/admin-user-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { listAdminMaps, listAdminUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

const formatDate = (date: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);

export default async function AdminPage() {
  const admin = await requireAdmin();
  const [users, maps] = await Promise.all([listAdminUsers(), listAdminMaps()]);
  return <main className="min-h-screen p-2 sm:p-8">
    <section className="mx-auto min-h-[calc(100vh-1rem)] max-w-7xl overflow-hidden rounded-2xl border bg-surface/90 shadow-xl backdrop-blur sm:min-h-[calc(100vh-4rem)] sm:rounded-[2rem]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b px-4 py-4 sm:px-8 sm:py-5"><div><p className="font-display text-2xl tracking-[-0.04em]">MapperJS</p><p className="mt-1 text-xs text-muted">Administration · @{admin.username}</p></div><div className="flex items-center gap-3"><Link className="text-sm font-semibold text-muted transition hover:text-accent" href="/workspace">Retour à mon espace</Link><ThemeToggle initialTheme={admin.theme} persist /></div></header>
      <div className="grid gap-8 p-4 sm:p-8">
        <section><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Comptes</p><h1 className="mt-2 font-display text-3xl tracking-[-0.04em]">Utilisateurs enregistrés</h1></div><span className="rounded-full border px-3 py-1 text-xs text-muted">{users.length}</span></div><div className="mt-5 grid gap-4 lg:grid-cols-2">{users.map((user) => <AdminUserCard key={user.id} user={{ id: user.id, email: user.email, username: user.username, admin: user.admin, createdAt: formatDate(user.createdAt), mapCount: user._count.createdMaps, sessionCount: user._count.sessions, current: user.id === admin.id }} />)}</div></section>
        <section><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Modération</p><h2 className="mt-2 font-display text-3xl tracking-[-0.04em]">Cartes de la plateforme</h2></div><span className="rounded-full border px-3 py-1 text-xs text-muted">{maps.length}</span></div><div className="mt-5 grid gap-4 lg:grid-cols-2">{maps.map((map) => <AdminMapCard key={map.id} map={{ id: map.id, name: map.name, description: map.description, visibility: map.visibility, creatorUsername: map.creator.username, creatorEmail: map.creator.email, updatedAt: formatDate(map.updatedAt), invitationCount: map._count.invitations }} />)}</div></section>
      </div>
    </section>
  </main>;
}
