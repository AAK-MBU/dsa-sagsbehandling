<script lang="ts">
  import { onMount } from "svelte";
  import { fly } from "svelte/transition";

  import { page } from "$app/stores";

  import Elevoplysninger from "$lib/components/Elevoplysninger.svelte";
  import ReadOnlyNotice from "$lib/components/ReadOnlyNotice.svelte";
  import { areas } from "$lib/areas";
  import { alderTekst, type ElevSag } from "$lib/elevsag";
  import { laesplads, markergendan, tilbagelink, type Plads } from "$lib/tilbage";
  import { skoleaarTekst } from "$lib/skolebegynder";
  import { formatCpr } from "$lib/tableColumnConfig";

  /**
   * The student page — one per child, for every area.
   *
   * One card for the child, with the protection warnings above it: name, CPR,
   * age and Køn on one line on top, the stamdata under them (until R15 these were two cards,
   * as befordringssystemet's /sag/[cpr]). Under the card, DSA's own part: tabs about the child, each its own route, so the back
   * button and a reload stay on it. The custody holders are a tab too
   * (Familie og myndighed); there is no Elev / Forældremyndighed switch.
   *
   *   Aktiv sag              /elev/{cpr}               the open case, any area
   *   Institutionshistorik   /elev/{cpr}/institutionshistorik   dagtilbud and school
   *   Tidligere sprogvurderinger  /elev/{cpr}/tidligere-sprogvurderinger  Hjernen og Hjertet and DSA (R30)
   *   Familie og myndighed   /elev/{cpr}/familie-og-myndighed
   *   Tidligere afgørelser   /elev/{cpr}/afgoerelser   closed cases, any area
   *
   * (A "Sprog og støtte" tab showed mother tongue, language support, PPR and
   * arrival as periods; it went in 2026-12 (Q76). The current values stand
   * in the card.)
   *
   * Scrolled past the child's name, a slim name bar appears under the top
   * bar (R1), so the caseworker still sees whose case it is.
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
    { href: `/elev/${cpr}/institutionshistorik`, label: "Institutionshistorik", route: "/elev/[cpr]/institutionshistorik" },
    { href: `/elev/${cpr}/tidligere-sprogvurderinger`, label: "Tidligere sprogvurderinger", route: "/elev/[cpr]/tidligere-sprogvurderinger" },
    { href: `/elev/${cpr}/familie-og-myndighed`, label: "Familie og myndighed", route: "/elev/[cpr]/familie-og-myndighed" },
    { href: `/elev/${cpr}/afgoerelser`, label: "Tidligere afgørelser", route: "/elev/[cpr]/afgoerelser", antal: data.afgoerelser.length }
  ]);

  // An afgørelse's own page (afgoerelser/{omraade}/{id}) keeps its list's tab lit.
  const erAktivFane = (f: Fane) => {
    const r = $page.route.id ?? "";
    return f.route === "/elev/[cpr]" ? r === f.route : r === f.route || r.startsWith(`${f.route}/`);
  };

  // "Tilbage til oversigten" (R29): to the overview the child was opened
  // from, as it was left, else to the overview of the active case's area, or
  // of the most recently closed case when none is open (Q91). The note is in
  // the browser, so it is read after mount and again for each child.
  let plads: Plads | null = $state(null);
  $effect(() => {
    void cpr;
    plads = laesplads();
  });
  const tilbage = $derived(tilbagelink(plads, cpr, aktiv?.omraade ?? (data.afgoerelser as ElevSag[])[0]?.omraade ?? null));
  const tilbageTekst = $derived(
    tilbage?.fraoversigt
      ? "Tilbage til oversigten"
      : `Til oversigten over ${(areas.find((a) => a.href === tilbage?.href)?.short ?? "sagerne").toLowerCase()}`
  );

  const initial = $derived((stamdata?.adresseringsnavn ?? "?").charAt(0).toUpperCase());

  // The warning names the specific parents, so the caseworker does not have
  // to look them up to see who the restriction applies to. The flag is a BIT
  // read through text(): false from SQL Server, 0 from other drivers — a
  // strict === false would miss the warning there, so test for "set and not
  // true". NULL (not registered) is not a restriction.
  const maaIkkeVide = (p: any) => p.maa_vide_barns_adresse !== null && p.maa_vide_barns_adresse !== undefined && !p.maa_vide_barns_adresse;
  const fratagne = $derived(parents.filter(maaIkkeVide));

  // "5 år 8 mdr." (Q57), here and in the name bar.
  const alder = $derived(alderTekst(cpr));

  // The name bar's warning sign says on hover what the alert above the card
  // says, since that alert scrolls away with the card.
  const advarsel = $derived(
    [
      stamdata.navne_adresse_beskyttelse ? "Barnet har navne- og/eller adressebeskyttelse." : null,
      fratagne.length > 0
        ? `${fratagne.map((p) => p.adresseringsnavn ?? formatCpr(p.cpr_foraelder)).join(", ")} må ikke kende barnets adresse.`
        : null
    ]
      .filter(Boolean)
      .join(" ")
  );

  // The name bar shows once the name row has gone up under the top bar.
  // Watching for that (rather than listening to every scroll) costs nothing
  // while the page sits still. The top bar's height comes from app.css, so
  // the bar appears exactly as the name disappears behind it.
  let navnelinje: HTMLElement | undefined = $state();
  let visNavnebar = $state(false);

  onMount(() => {
    if (!navnelinje) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbjaelke-hoejde")) || 56;
    const iagttager = new IntersectionObserver(
      ([e]) => {
        visNavnebar = !e.isIntersecting && e.boundingClientRect.top < top;
      },
      { rootMargin: `-${top}px 0px 0px 0px` }
    );
    iagttager.observe(navnelinje);
    return () => iagttager.disconnect();
  });
</script>


<!-- The name bar is 48px high, and anything sticky on the student page
     (Sagsforløb) hangs below it as well as below the top bar. -->
<main
  class="flex-1 min-w-0 px-6 md:px-10 py-8"
  style="--navnebar-hoejde: 48px; --fast-top: calc(var(--topbjaelke-hoejde) + var(--navnebar-hoejde) + 16px);"
>

  {#if visNavnebar}
    <div
      class="fixed inset-x-0 top-(--topbjaelke-hoejde) z-20 h-(--navnebar-hoejde) bg-white border-b border-[#d3cce2] shadow-sm"
      transition:fly={{ y: -8, duration: 150 }}
    >
      <div class="h-full px-6 md:px-10 flex items-center gap-3 text-sm whitespace-nowrap overflow-hidden">
        <span class="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0" style="background-color: #3b2168;">
          {initial}
        </span>
        <span class="font-bold truncate" style="color: #271347;">{stamdata.adresseringsnavn ?? "—"}</span>
        <span class="text-gray-500">
          <span class="font-mono">{formatCpr(cpr)}</span>
          {#if alder !== null}
            <span class="mx-1 text-gray-300">·</span>{alder}
          {/if}
        </span>
        {#if aktivTekst}
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-dsa-100 text-dsa-800">{aktivTekst}</span>
        {/if}
        {#if advarsel}
          <span class="text-red-600 shrink-0 cursor-help" title={advarsel} role="img" aria-label={advarsel}>
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </span>
        {/if}
      </div>
    </div>
  {/if}

  <section class="w-full">

    {#if tilbage}
      <a
        href={tilbage.href}
        class="group inline-flex items-center gap-1 mb-3 text-sm font-medium text-dsa-700"
        onclick={(e) => {
          // A plain click only: a new tab or window gets the overview fresh.
          if (tilbage?.fraoversigt && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) markergendan();
        }}
      >
        <span aria-hidden="true">←</span>
        <span class="group-hover:underline">{tilbageTekst}</span>
      </a>
    {/if}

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


    <!-- The child: name, CPR, age and Køn on one line (Q77 D, wrapping
         under the name when narrow), stamdata under it, for every area -->
    <div class="rounded-2xl px-4 md:px-6 py-5 mb-6 kort">
      <div class="flex items-center gap-3" bind:this={navnelinje}>
        <div class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style="background-color: #3b2168;">
          {initial}
        </div>
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 class="text-xl font-bold" style="color: #271347;">{stamdata.adresseringsnavn ?? "—"}</h1>
          <p class="text-sm text-gray-500">
            <span class="font-mono">{formatCpr(cpr)}</span>
            {#if alder !== null}
              <span class="mx-1.5 text-gray-300">·</span>{alder}
            {/if}
            <span class="mx-1.5 text-gray-300">·</span>{stamdata.koen ?? "Køn ukendt"}
          </p>
        </div>
      </div>

      <div class="mt-4 pt-4 border-t border-gray-100">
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
