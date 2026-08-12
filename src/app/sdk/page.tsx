import Link from "next/link";

export default function SdkPage() {
  return (
    <section className="py-12 sm:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">@mapper/map-theme-sdk · v1</p>
        <h1 className="mt-4 font-display text-4xl tracking-[-0.05em] sm:text-6xl">Construisez un langage visuel pour vos cartes.</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted">Le SDK définit un manifeste portable et validé pour personnaliser la topographie et la voirie sans coupler votre thème à l’application Mapper.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white" href="/sdk/editor">Ouvrir l’éditeur graphique</Link>
          <a className="rounded-xl border bg-surface/80 px-5 py-3 text-sm font-semibold hover:border-accent hover:text-accent" href="/map-theme-sdk.md">Lire la documentation technique</a>
        </div>
      </div>
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {[
          ["01", "Créer", "Partez d’un thème Mapper et ajustez visuellement toutes les propriétés du manifeste."],
          ["02", "Valider", "Le même schéma Zod alimente l’éditeur, l’import serveur et le futur package publié."],
          ["03", "Exporter", "Copiez ou téléchargez un JSON v1 portable, puis importez-le dans l’administration."],
        ].map(([step, title, description]) => (
          <article className="rounded-2xl border bg-surface/85 p-5" key={step}>
            <p className="font-mono text-xs text-accent">{step}</p>
            <h2 className="mt-6 font-display text-2xl">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 grid gap-4 rounded-2xl border bg-surface/85 p-5 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="font-display text-xl">Un package déjà délimité</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Le contrat vit dans <code className="rounded bg-canvas px-1.5 py-1">sdk/src</code>, sans dépendance à Next.js, Prisma ou au moteur de rendu. Il pourra être compilé et publié séparément plus tard.</p>
        </div>
        <a className="rounded-xl border px-4 py-2.5 text-center text-xs font-semibold hover:border-accent hover:text-accent" href="/map-theme.schema.json">Consulter le schéma</a>
      </div>
      <div className="mt-6 grid gap-4 rounded-2xl border border-accent/30 bg-surface/85 p-5 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="font-mono text-xs text-accent">@mapper/road-routing · v0.1</p>
          <h2 className="mt-2 font-display text-xl">Le routage, prêt pour plusieurs projets</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Le moteur headless calcule des itinéraires véhicule ou piéton à N points, respecte les sens, les trottoirs et les passages piétons, puis estime le temps de trajet. Il prévoit aussi plusieurs trajets enregistrables avec noms, arrêts et couleurs.</p>
        </div>
        <a className="rounded-xl border px-4 py-2.5 text-center text-xs font-semibold hover:border-accent hover:text-accent" href="/road-routing.md">Lire l’API de routage</a>
      </div>
    </section>
  );
}
