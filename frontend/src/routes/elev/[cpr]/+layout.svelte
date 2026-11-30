<script lang="ts">
  import { page } from "$app/stores";

  import Elevoplysninger from "$lib/components/Elevoplysninger.svelte";
  import ReadOnlyNotice from "$lib/components/ReadOnlyNotice.svelte";
  import type { ElevSag } from "$lib/elevsag";
  import { skoleaarTekst } from "$lib/skolebegynder";
  import { formatCpr } from "$lib/tableColumnConfig";

  /**
   * The student page — one per child, for every area.
   *
   * One card for the child, with the protection warnings above it: name, CPR
   * and age on top, the stamdata under them (until R15 these were two cards,
   * as befordringssystemet's /sag/[cpr]). Under the card, DSA's own part: tabs about the child, each its own route, so the back
   * button and a reload stay on it. The custody holders are a tab too
   * (Familie og myndighed); there is no Elev / Forældremyndighed switch.
   *
   *   Aktiv sag              /elev/{cpr}               the open case, any area
   *   Skolehistorik          /elev/{cpr}/skolehistorik
   *   Familie og myndighed   /elev/{cpr}/familie-og-myndighed
   *   Tidligere afgørelser   /elev/{cpr}/afgoerelser   closed cases, any area
   *   Sprog og støtte        /elev/{cpr}/sprog-og-stoette
   *
   * (Until the 2026-11 feedback round these were one tab per area, most of
   * them empty for any given child. A child has one open case at a time, so
   * the page opens on it and the tabs carry the history instead.)
   */
  let { data, children } = $props();

  const stamdata = $derived(data.stamdata);
  const parents = $derived(data.parents as any[]);
  const cpr = $derived(stamdata.cpr as string);

  const aktiv = $derived((data.aktiveSager as ElevSag[])[0] ?? null);

  // Shown in the first tab's label, so the caseworker sees what is open
  // without opening it.
  const aktivTekst = $derived(
    aktiv ? `${aktiv.type}${aktiv.omraade === "skolebegynder" && aktiv.skoleaar ? ` ${skoleaarTekst(aktiv.skoleaar)}` : ""}` : null
  );

  type Fane = { href: string; label: string; route: string; antal?: number; detalje?: string | null };

  const faner = $derived<Fane[]>([
    { href: `/elev/${cpr}`, label: "Aktiv sag", route: "/elev/[cpr]", detalje: aktivTekst },
    { href: `/elev/${cpr}/skolehistorik`, label: "Skolehistorik", route: "/elev/[cpr]/skolehistorik" },
    { href: `/elev/${cpr}/familie-og-myndighed`, label: "Familie og myndighed", route: "/elev/[cpr]/familie-og-myndighed" },
    { href: `/elev/${cpr}/afgoerelser`, label: "Tidligere afgørelser", route: "/elev/[cpr]/afgoerelser", antal: data.afgoerelser.length },
    { href: `/elev/${cpr}/sprog-og-stoette`, label: "Sprog og støtte", route: "/elev/[cpr]/sprog-og-stoette" }
  ]);

  // An afgørelse's own page (afgoerelser/{omraade}/{id}) keeps its list's tab lit.
  const erAktivFane = (f: Fane) => {
    const r = $page.route.id ?? "";
    return f.route === "/elev/[cpr]" ? r === f.route : r === f.route || r.startsWith(`${f.route}/`);
  };

  const initial = $derived((stamdata?.adresseringsnavn ?? "?").charAt(0).toUpperCase());

  // The warning names the specific parents, so the caseworker does not have
  // to look them up to see who the restriction applies to. The flag is a BIT
  // read through text(): false from SQL Server, 0 from other drivers — a
  // strict === false would miss the warning there, so test for "set and not
  // true". NULL (not registered) is not a restriction.
  const maaIkkeVide = (p: any) => p.maa_vide_barns_adresse !== null && p.maa_vide_barns_adresse !== undefined && !p.maa_vide_barns_adresse;
  const fratagne = $derived(parents.filter(maaIkkeVide));

  // As befordringssystemet: age from the first 6 digits of the CPR (DDMMYY).
  // Century: YY up to this year's two digits is this century, otherwise the
  // last. Correct for every school-age child.
  function alderFraCpr(c: string): number | null {
    if (!c || c.length < 10) return null;
    const dd = parseInt(c.slice(0, 2), 10);
    const mm = parseInt(c.slice(2, 4), 10);
    const yy = parseInt(c.slice(4, 6), 10);
    const nu = new Date();
    const aarhundrede = yy <= nu.getFullYear() % 100 ? 2000 : 1900;
    const foedt = new Date(aarhundrede + yy, mm - 1, dd);
    let alder = nu.getFullYear() - foedt.getFullYear();
    if (nu.getMonth() < foedt.getMonth() || (nu.getMonth() === foedt.getMonth() && nu.getDate() < foedt.getDate())) alder--;
    return isNaN(alder) ? null : alder;
  }

  const alder = $derived(alderFraCpr(cpr));
</script>


<main class="flex-1 min-w-0 px-6 md:px-10 py-8">
  <section class="w-full">

    <ReadOnlyNotice />

    <!-- Protection: one warning, a line per reason — impossible to miss,
         without two full-width boxes above the child's name. -->
    {#if stamdata.navne_adresse_beskyttelse || fratagne.length > 0}
      <div class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 flex gap-3" role="alert">
        <svg class="w-5 h-5 shrink-0 text-red-600 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
        <ul class="text-[13px] space-y-1">
          {#if stamdata.navne_adresse_beskyttelse}
            <li>Barnet har <strong>navne- og/eller adressebeskyttelse</strong>.</li>
          {/if}
          {#if fratagne.length > 0}
            <li>
              {fratagne.map((p) => `${p.adresseringsnavn ?? ""} (${formatCpr(p.cpr_foraelder)})`).join(", ")}
              må ikke kende barnets adresse, og I må derfor <strong>ikke</strong> på nogen måde videregive
              oplysninger om barnets opholdssted til {fratagne.length === 1 ? "denne forælder" : "disse forældre"}.
            </li>
          {/if}
        </ul>
      </div>
    {/if}


    <!-- The child: name on top, stamdata under it, for every area -->
    <div class="rounded-2xl px-4 md:px-6 py-5 mb-6 kort">
      <div class="flex items-center gap-4">
        <div class="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl shrink-0" style="background-color: #3b2168;">
          {initial}
        </div>
        <div>
          <h1 class="text-xl font-bold" style="color: #271347;">{stamdata.adresseringsnavn ?? "—"}</h1>
          <p class="text-sm text-gray-500 mt-0.5">
            <span class="font-mono">{formatCpr(cpr)}</span>
            {#if alder !== null}
              <span class="mx-1.5 text-gray-300">·</span>{alder} år
            {/if}
          </p>
        </div>
      </div>

      <div class="mt-5 pt-5 border-t border-gray-100">
        <Elevoplysninger elev={stamdata} titel={null} />
      </div>
    </div>

    <!-- The child's tabs. Each is a route. -->
    <nav class="flex gap-1 border-b border-dsa-100 mb-5 flex-wrap" aria-label="Elevens faner">
      {#each faner as f (f.route)}
        {@const valgt = erAktivFane(f)}
        <a
          href={f.href}
          class="px-4 py-2.5 text-sm font-medium -mb-px border-b-2 transition-colors {valgt
            ? 'border-dsa-600 text-dsa-800'
            : 'border-transparent text-gray-500 hover:text-dsa-700'}"
          aria-current={valgt ? "page" : undefined}
        >
          {f.label}
          {#if f.detalje}
            <span class="ml-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-dsa-100 text-dsa-800">{f.detalje}</span>
          {/if}
          {#if f.antal !== undefined}
            <span class="ml-1.5 inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 rounded-full text-[11px] font-bold {f.antal > 0 ? 'bg-dsa-100 text-dsa-800' : 'bg-gray-100 text-gray-400'}">
              {f.antal}
            </span>
          {/if}
        </a>
      {/each}
    </nav>

    {@render children()}

  </section>
</main>
