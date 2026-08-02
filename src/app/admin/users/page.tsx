import { AdminUserCard } from "@/components/admin-user-card";
import { listAdminUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

const formatDate = (date: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  const users = await listAdminUsers();
  return <section><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Comptes</p><h1 className="mt-2 font-display text-3xl tracking-[-0.04em]">Utilisateurs enregistrés</h1></div><span className="rounded-full border px-3 py-1 text-xs text-muted">{users.length}</span></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">{users.map((user) => <AdminUserCard key={user.id} user={{ id: user.id, email: user.email, username: user.username, admin: user.admin, createdAt: formatDate(user.createdAt), mapCount: user._count.createdMaps, sessionCount: user._count.sessions, current: user.id === admin.id }} />)}</div>
    {!users.length ? <p className="mt-8 rounded-2xl border border-dashed p-8 text-center text-sm text-muted">Aucun utilisateur enregistré.</p> : null}
  </section>;
}
