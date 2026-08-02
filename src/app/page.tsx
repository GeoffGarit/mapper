import { redirect } from "next/navigation";

import { AuthPanel } from "@/components/auth-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  if (await getCurrentUser()) {
    redirect("/workspace");
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-3 py-16 sm:px-8 sm:py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,color-mix(in_srgb,var(--accent)_16%,transparent),transparent_35%),radial-gradient(circle_at_85%_80%,color-mix(in_srgb,var(--ink)_8%,transparent),transparent_32%)]" />

      <div className="absolute right-5 top-5 sm:right-8 sm:top-8">
        <ThemeToggle initialTheme="SYSTEM" />
      </div>

      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border bg-surface/95 shadow-2xl shadow-black/10 backdrop-blur sm:rounded-[2rem] md:grid-cols-[1.05fr_.95fr] dark:shadow-black/40">
        <div className="relative overflow-hidden border-b border-white/10 bg-[linear-gradient(145deg,#2e1065,#14032d_55%,#050109)] px-6 py-8 text-white md:hidden">
          <div className="absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,.14)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.14)_1px,transparent_1px)] [background-size:32px_32px]" />
          <p className="relative text-[0.65rem] font-semibold tracking-[0.25em] text-white/60">
            MAPPER / 00°00′
          </p>
          <h1 className="relative mt-4 max-w-sm font-display text-4xl leading-none tracking-[-0.05em]">
            Dessinez des mondes sans limites
          </h1>
        </div>
        <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden border-r border-white/10 bg-[linear-gradient(145deg,#2e1065,#14032d_55%,#050109)] p-12 text-white md:flex">
          <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.14)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.14)_1px,transparent_1px)] [background-size:48px_48px]" />
          <div className="relative">
            <p className="font-sans text-xs font-semibold tracking-[0.3em] text-white/60">
              MAPPER / 00°00′
            </p>
            <h1 className="mt-10 max-w-md font-display text-6xl leading-[0.94] tracking-[-0.05em]">
              Dessinez des mondes sans limites
            </h1>
          </div>
          <p className="relative max-w-sm text-sm leading-7 text-white/70">
            Votre atelier cartographique personnel. Les premiers outils de
            création arriveront bientôt.
          </p>
        </div>

        <AuthPanel />
      </section>
    </main>
  );
}
