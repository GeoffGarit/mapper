import Link from "next/link";

const sections = [
  { href: "/admin/users", eyebrow: "Comptes", title: "Utilisateurs", description: "Consulter, modifier ou supprimer les comptes enregistrés." },
  { href: "/admin/maps", eyebrow: "Modération", title: "Cartes", description: "Gérer la publication et la suppression des cartes de la plateforme." },
  { href: "/admin/road-presets", eyebrow: "Voiries", title: "Presets routiers", description: "Administrer le catalogue de types de routes proposé dans toutes les cartes." },
  { href: "/admin/map-themes", eyebrow: "Rendu", title: "Thèmes de carte", description: "Prévisualiser les rendus et importer des thèmes compatibles avec le SDK." },
];

export default function AdminPage() {
  return <section className="grid min-h-[60vh] content-center gap-8">
    <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Administration</p><h1 className="mt-3 font-display text-4xl tracking-[-0.04em] sm:text-5xl">Tableau de bord</h1><p className="mt-4 text-sm leading-6 text-muted">Sélectionnez le type d’objet que vous souhaitez gérer.</p></div>
    <nav aria-label="Types d’objets administrables" className="mx-auto grid w-full max-w-5xl gap-4 md:grid-cols-2 xl:grid-cols-4">
      {sections.map((section) => <Link className="group rounded-2xl border bg-canvas/45 p-5 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg" href={section.href} key={section.href}><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{section.eyebrow}</p><h2 className="mt-3 text-xl font-semibold">{section.title}</h2><p className="mt-2 text-sm leading-6 text-muted">{section.description}</p><span className="mt-5 inline-flex text-sm font-semibold text-accent">Gérer →</span></Link>)}
    </nav>
  </section>;
}
