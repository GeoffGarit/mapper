import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import { CreateMapForm } from "@/components/create-map-form";
import { DeleteMapButton } from "@/components/delete-map-button";
import { EditMapForm } from "@/components/edit-map-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireUser } from "@/lib/auth";
import { listUserMaps } from "@/lib/maps";

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams?: Promise<{ edit?: string }>;
} = {}) {
  const user = await requireUser();
  const maps = await listUserMaps(user.id);
  const editId = (await searchParams)?.edit;
  const editableMap = maps.find(
    (map) => map.id === editId && map.creatorId === user.id,
  );

  return (
    <main className="min-h-screen p-2 sm:p-8">
      <section className="mx-auto min-h-[calc(100vh-1rem)] max-w-7xl overflow-hidden rounded-2xl border bg-surface/90 shadow-xl shadow-black/5 backdrop-blur sm:min-h-[calc(100vh-4rem)] sm:rounded-[2rem] dark:shadow-black/30">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b px-4 py-4 sm:px-8 sm:py-5">
          <div>
            <p className="font-display text-2xl tracking-[-0.04em]">Mapper</p>
            <p className="mt-1 text-xs text-muted">
              Catalogue de @{user.username}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-3">
            {user.admin ? (
              <Link
                className="rounded-full border border-accent/40 px-3 py-2 text-xs font-semibold text-accent transition hover:bg-accent/10 sm:text-sm"
                href="/admin"
                rel="noopener noreferrer"
                target="_blank"
              >
                Administration
              </Link>
            ) : null}
            <Link
              className="text-xs font-semibold text-muted transition hover:text-accent sm:text-sm"
              href="/library"
            >
              Bibliothèque publique
            </Link>
            <ThemeToggle initialTheme={user.theme} persist />
            <form action={logoutAction}>
              <button
                className="h-10 rounded-full border px-3 text-xs font-semibold transition hover:border-accent hover:text-accent sm:h-11 sm:px-5 sm:text-sm"
                type="submit"
              >
                Déconnexion
              </button>
            </form>
          </div>
        </header>

        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:p-8">
          <section>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                  Vos atlas
                </p>
                <h1 className="mt-2 font-display text-3xl tracking-[-0.04em] sm:text-4xl">
                  Catalogue de cartes
                </h1>
              </div>
              <span className="rounded-full border px-3 py-1 text-xs text-muted">
                {maps.length} carte{maps.length === 1 ? "" : "s"}
              </span>
            </div>

            {maps.length === 0 ? (
              <div className="mt-8 grid min-h-72 place-items-center rounded-3xl border border-dashed bg-canvas/40 p-8 text-center">
                <div>
                  <p className="font-display text-2xl">
                    Votre catalogue est vide.
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    Créez votre première carte avec le formulaire.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2">
                {maps.map((map) => {
                  const isOwner = map.creatorId === user.id;
                  const role = isOwner
                    ? "Créateur"
                    : map.invitations[0]?.role === "EDITOR"
                      ? "Éditeur"
                      : "Lecteur";
                  return (
                    <article
                      className="group flex flex-col overflow-hidden rounded-3xl border bg-canvas/45 transition-all duration-300 ease-out will-change-transform hover:-translate-y-1 hover:border-accent hover:shadow-xl hover:shadow-black/10"
                      key={map.id}
                    >
                      <Link className="flex-1 p-5" href={`/maps/${map.id}`}>
                        <div className="flex items-center justify-between gap-3 text-xs text-muted">
                          <span className="flex items-center gap-1.5">
                            {map.visibility === "PRIVATE" ? (
                              <svg
                                aria-hidden="true"
                                className="size-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  d="M7 10V7a5 5 0 0 1 10 0v3m-11 0h12v10H6V10Z"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="1.8"
                                />
                              </svg>
                            ) : (
                              <svg
                                aria-hidden="true"
                                className="size-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  cx="12"
                                  cy="12"
                                  r="9"
                                  strokeWidth="1.8"
                                />
                                <path
                                  d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9S14.4 18.5 12 21c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="1.8"
                                />
                              </svg>
                            )}
                            {map.visibility === "PRIVATE"
                              ? "Privée"
                              : "Publique"}
                          </span>
                          <span>{role}</span>
                        </div>
                        <h2 className="mt-8 text-2xl font-semibold tracking-[-0.03em] transition-colors group-hover:text-accent">
                          {map.name}
                        </h2>
                        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
                          {map.description || "Aucune description."}
                        </p>
                        {!isOwner ? (
                          <p className="mt-5 text-xs text-muted">
                            Partagée par @{map.creator.username}
                          </p>
                        ) : null}
                      </Link>
                      {isOwner ? (
                        <div className="grid grid-cols-2 border-t">
                          <Link
                            className="flex min-w-0 items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-muted transition-colors hover:bg-accent/10 hover:text-accent"
                            href={`/workspace?edit=${map.id}#map-form`}
                          >
                            <svg
                              aria-hidden="true"
                              className="size-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                d="m4 16.5-.5 4 4-.5L19 8.5 15.5 5 4 16.5ZM13.5 7l3.5 3.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                              />
                            </svg>
                            Modifier
                          </Link>
                          <DeleteMapButton mapId={map.id} mapName={map.name} />
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside>
            {editableMap ? (
              <EditMapForm
                map={{
                  id: editableMap.id,
                  name: editableMap.name,
                  description: editableMap.description,
                  visibility: editableMap.visibility,
                }}
              />
            ) : (
              <CreateMapForm />
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
