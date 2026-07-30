import { AdminMapCard } from "@/components/admin-map-card";
import { listAdminMaps } from "@/lib/admin";

const formatDate = (date: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);

export default async function AdminMapsPage() {
  const maps = await listAdminMaps();
  return <section><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Modération</p><h1 className="mt-2 font-display text-3xl tracking-[-0.04em]">Cartes de la plateforme</h1></div><span className="rounded-full border px-3 py-1 text-xs text-muted">{maps.length}</span></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">{maps.map((map) => <AdminMapCard key={map.id} map={{ id: map.id, name: map.name, description: map.description, visibility: map.visibility, creatorUsername: map.creator.username, creatorEmail: map.creator.email, updatedAt: formatDate(map.updatedAt), invitationCount: map._count.invitations }} />)}</div>
    {!maps.length ? <p className="mt-8 rounded-2xl border border-dashed p-8 text-center text-sm text-muted">Aucune carte à administrer.</p> : null}
  </section>;
}
