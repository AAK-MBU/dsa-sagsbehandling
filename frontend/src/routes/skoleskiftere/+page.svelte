<script lang="ts">
  import { onMount } from "svelte";

  import { goto, invalidateAll } from "$app/navigation";
  import { page } from "$app/stores";

  import { backendFetch } from "$lib/client/backendFetch";
  import DataTable, { type DataTableColumn } from "$lib/components/DataTable.svelte";
  import Kolonnevaelger from "$lib/components/Kolonnevaelger.svelte";
  import ReadOnlyNotice from "$lib/components/ReadOnlyNotice.svelte";
  import { esc } from "$lib/html";
  import { dato, fejltekst, skoleaarTekst, type Lookups } from "$lib/skolebegynder";
  import {
    FANER,
    VENTETID_GRAENSE,
    faneFraQuery,
    iFane,
    sagHref,
    type Fane,
    type SkoleskifterRow
  } from "$lib/skoleskifter";
  import { formatCpr, getStatusBadgeClass } from "$lib/tableColumnConfig";

  /**
   * Skoleskiftere og tilflyttere — the overview (draft).
   *
   * From the sketch: the two kinds side by side as tabs, and the cases with
   * PPR with how long they have been there. The case is worked on its own
   * page; the area has no mass handling like skolebegyndere. The one field
   * set here is the caseworker (R28, Q90), saved as soon as it is picked.
   */
  export let data;

  $: sager = data.sager as SkoleskifterRow[];
  $: lookups = data.lookups as Lookups;
  $: kanRedigere = data.user?.can_edit === true;
  $: fane = faneFraQuery($page.url.searchParams.get("fane"));

  // The table remembers its filters per tab.
  $: filterkey = `skoleskiftere.${fane}`;

  $: faneSager = sager.filter((s) => iFane(s, fane));
  $: antal = Object.fromEntries(FANER.map((f) => [f.id, sager.filter((s) => iFane(s, f.id)).length])) as Record<Fane, number>;

  function skiftFane(ny: Fane) {
    goto(`?fane=${ny}`, { replaceState: true, noScroll: true, keepFocus: true });
  }

  const FAST = "w-px";
  const ombryd = (html: string, maxRem = 10) =>
    `<span style="white-space: normal; display: inline-block; max-width: ${maxRem}rem;">${html}</span>`;
  const chip = (tekst: string, klasse: string, title = "") =>
    `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold ${klasse}"${title ? ` title="${esc(title)}"` : ""}>${esc(tekst)}</span>`;

  $: sagsbehandlerValg = lookups.sagsbehandlere.map((o) => ({ value: o.id, label: o.label }));

  $: alleKolonner = [
    {
      key: "navn",
      label: "Navn",
      filterType: "text",
      filterValues: (r: SkoleskifterRow) => [r.navn ?? "", r.cpr, formatCpr(r.cpr)],
      render: (r: SkoleskifterRow) => {
        const maerker = [r.navne_adresse_beskyttelse ? chip("Beskyttet", "bg-red-100 text-red-700") : ""].filter(Boolean);
        return ombryd(
          `<a href="${sagHref(r)}" class="font-semibold text-dsa-700 hover:underline">${esc(r.navn ?? "—")}</a>` +
            `<span class="block font-mono text-[12px] text-gray-500">${esc(formatCpr(r.cpr))}</span>` +
            (maerker.length ? `<span class="mt-1 flex flex-wrap gap-1">${maerker.join("")}</span>` : ""),
          12
        );
      }
    },
    { key: "variant", label: "Type", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.variant), 7) },
    // Q90: set here as well as on the case. Read-only on a closed case, as
    // the API refuses to change one.
    {
      key: "sagsbehandler_id",
      label: "Sagsbehandler",
      filterType: "select",
      multiSelect: true,
      editable: true,
      selectOptions: sagsbehandlerValg,
      filterValues: (r: SkoleskifterRow) => [r.sagsbehandler_tekst ?? ""],
      render: (r: SkoleskifterRow) => ombryd(esc(r.sagsbehandler_tekst ?? ""))
    },
    // Straight from the parents (modtagelsesklasse) or through the school's form.
    { key: "indgang", label: "Indgang", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.indgang), 8) },
    {
      key: "status_tekst",
      label: "Status",
      filterType: "select",
      multiSelect: true,
      render: (r: SkoleskifterRow) =>
        `<span class="inline-block px-2 py-0.5 rounded text-xs font-medium whitespace-normal max-w-[7.5rem] ${getStatusBadgeClass(r.status_tekst)}">${esc(r.status_tekst)}</span>`
    },
    { key: "klassetrin_ansoegning", class: FAST, label: "Klasse", filterType: "select", multiSelect: true },
    { key: "nuvaerende_skole", label: "Nuværende skole", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.nuvaerende_skole ?? "")) },
    { key: "oensket_skole", label: "Ønsket skole", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.oensket_skole ?? "")) },
    { key: "skoleaar", class: FAST, label: "Skoleår", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => esc(r.skoleaar === null ? "" : skoleaarTekst(r.skoleaar)) },
    { key: "modtaget_tidspunkt", class: FAST, label: "Modtaget", filterType: "text", render: (r: SkoleskifterRow) => esc(dato(r.modtaget_tidspunkt)) },
    {
      key: "ventetid_dage",
      class: FAST,
      label: "Ventetid",
      filterType: "text",
      // The sketch's "14 dage": a case waiting longer is marked.
      render: (r: SkoleskifterRow) =>
        r.ventetid_dage === null
          ? ""
          : r.ventetid_dage > VENTETID_GRAENSE && r.status_tekst !== "Afsluttet"
            ? `<span class="px-1.5 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">${r.ventetid_dage} dage</span>`
            : esc(`${r.ventetid_dage} dage`)
    },
    { key: "dage_hos_ppr", class: FAST, label: "Hos PPR", filterType: "text", render: (r: SkoleskifterRow) => esc(r.dage_hos_ppr === null ? "" : `${r.dage_hos_ppr} dage`) },
    { key: "skoletilbud_matrikel", label: "Skoletilbud", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.skoletilbud_matrikel ?? "")) },
    { key: "skoletilbudstype_tekst", label: "Skoletilbudstype", filterType: "select", multiSelect: true, render: (r: SkoleskifterRow) => ombryd(esc(r.skoletilbudstype_tekst ?? "")) },
    { key: "esdh_noegle", class: FAST, label: "SagsID", filterType: "text", render: (r: SkoleskifterRow) => (r.esdh_noegle ? `<span class="font-mono text-[12px]">${esc(r.esdh_noegle)}</span>` : "") }
  ] satisfies DataTableColumn[];

  // -----------------------------
  // Column chooser (R28, as on skolebegynder) — per tab, remembered in this
  // browser
  // -----------------------------

  // Each tab's default: what the work in that tab needs. "Eksterne skift og
  // tilflyttere" shows the type, as it holds both Tilflytter and Skoleskift
  // eksternt (Q89). In the order the grid shows them.
  const STANDARD_KOLONNER: Record<Fane, string[]> = {
    skoleskiftere: ["navn", "sagsbehandler_id", "indgang", "status_tekst", "klassetrin_ansoegning", "nuvaerende_skole", "oensket_skole", "skoleaar", "modtaget_tidspunkt", "ventetid_dage", "esdh_noegle"],
    tilflyttere: ["navn", "variant", "sagsbehandler_id", "indgang", "status_tekst", "klassetrin_ansoegning", "nuvaerende_skole", "oensket_skole", "skoleaar", "modtaget_tidspunkt", "ventetid_dage", "esdh_noegle"],
    "hos-ppr": ["navn", "variant", "sagsbehandler_id", "klassetrin_ansoegning", "oensket_skole", "modtaget_tidspunkt", "dage_hos_ppr", "esdh_noegle"],
    afsluttede: ["navn", "variant", "sagsbehandler_id", "klassetrin_ansoegning", "oensket_skole", "skoletilbud_matrikel", "skoletilbudstype_tekst", "modtaget_tidspunkt", "ventetid_dage", "esdh_noegle"]
  };

  // Navn stays first: it is the column that stays in view when the grid
  // scrolls sideways.
  const fastekolonner = ["navn"];

  // Bump the version when a default changes, so choices saved against the
  // old default do not hide the new one.
  const KOLONNE_NOEGLE = "dsa.skoleskiftere.kolonner.v1";

  let synlige: Record<string, string[]> = { ...STANDARD_KOLONNER };

  // Read after mount: the server renders the defaults. Storage can be
  // missing or refuse; the defaults then stay. Only lists are taken.
  onMount(() => {
    try {
      const gemt = JSON.parse(localStorage.getItem(KOLONNE_NOEGLE) ?? "null");
      if (gemt && typeof gemt === "object") {
        const lister = Object.entries(gemt).filter(
          (e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((k) => typeof k === "string")
        );
        synlige = { ...synlige, ...Object.fromEntries(lister) };
      }
    } catch {
      // ignore
    }
  });

  function saetkolonner(ny: string[]) {
    synlige = { ...synlige, [fane]: ny };
    try {
      localStorage.setItem(KOLONNE_NOEGLE, JSON.stringify(synlige));
    } catch {
      // ignore
    }
  }

  // The tab's shown columns, in the order chosen; keys of columns that no
  // longer exist are skipped.
  $: valgteliste = synlige[fane] ?? STANDARD_KOLONNER[fane];
  $: kolonner = valgteliste
    .map((key) => alleKolonner.find((k) => k.key === key))
    .filter((k): k is (typeof alleKolonner)[number] => k !== undefined);


  // -----------------------------
  // Sagsbehandler, saved when picked (Q90)
  // -----------------------------

  // The pick shows in the grid while it is saved (the cell turns amber);
  // after the save the reloaded row shows it.
  let gemmer: Record<number, Record<string, any>> = {};
  let besked: { type: "ok" | "fejl"; tekst: string } | null = null;

  async function aendrCelle(row: SkoleskifterRow, key: string, value: any) {
    if (key !== "sagsbehandler_id" || value === row.sagsbehandler_id) return;
    const id = row.skoleskifter_id;
    gemmer = { ...gemmer, [id]: { sagsbehandler_id: value } };
    besked = null;

    try {
      const res = await backendFetch(`/skoleskifter/${id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sagsbehandler_id: value })
      });
      if (!res.ok) {
        besked = { type: "fejl", tekst: `Sagsbehandleren for ${row.navn ?? "sagen"} blev ikke gemt: ${await fejltekst(res)}` };
      }
      await invalidateAll();
    } catch {
      besked = { type: "fejl", tekst: "Sagsbehandleren blev ikke gemt. Prøv igen." };
    } finally {
      const { [id]: _, ...rest } = gemmer;
      gemmer = rest;
    }
  }

  let filteredCount = 0;
</script>


<section class="w-full">

  <ReadOnlyNotice />

  <div class="mb-6">
    <h1 class="text-[26px] font-bold" style="color: #271347;">Skoleskiftere og -tilflyttere</h1>
    <p class="text-[13px] text-gray-500 mt-1">Ældste ansøgning øverst. Kladde — sagen behandles på elevens side.</p>
  </div>

  <!-- Tabs, boxed as on the skolebegynder overview -->
  <div class="flex gap-2 mb-5 flex-wrap" role="tablist">
    {#each FANER as f}
      <button
        type="button"
        role="tab"
        aria-selected={fane === f.id}
        class="inline-flex items-center px-4 py-2 rounded-lg border text-sm font-medium transition-colors {fane === f.id
          ? 'text-white border-transparent shadow'
          : 'bg-white text-gray-700 border-[#d3cce2] shadow-sm hover:bg-dsa-50 hover:border-dsa-400 hover:text-dsa-800'}"
        style={fane === f.id ? "background-color: #271347;" : ""}
        on:click={() => skiftFane(f.id)}
      >
        {f.label}
        <span
          class="ml-2 inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 rounded-full text-[11px] font-bold {f.id === 'hos-ppr' && antal[f.id] > 0
            ? 'bg-amber-500 text-white'
            : fane === f.id
              ? 'bg-white/20 text-white'
              : 'bg-dsa-100 text-dsa-800'}"
        >
          {antal[f.id]}
        </span>
      </button>
    {/each}
  </div>

  {#if besked}
    <div
      class="mb-4 px-4 py-2.5 rounded-lg text-sm flex items-start justify-between gap-4 {besked.type === 'ok'
        ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
        : 'bg-red-50 text-red-800 border border-red-100'}"
      role={besked.type === "fejl" ? "alert" : "status"}
    >
      <span>{besked.tekst}</span>
      <button type="button" class="text-xs font-medium hover:underline" on:click={() => (besked = null)}>Luk</button>
    </div>
  {/if}

  <!-- Toolbar: count, column chooser -->
  <div class="flex items-center justify-between gap-4 mb-3 flex-wrap">
    <p class="text-[13px] text-gray-500">Viser {filteredCount} af {faneSager.length} sager</p>
    <Kolonnevaelger
      alle={alleKolonner}
      valgte={valgteliste}
      standard={STANDARD_KOLONNER[fane]}
      faste={fastekolonner}
      onchange={saetkolonner}
    />
  </div>

  <div class="rounded-2xl overflow-hidden kort">
    <DataTable
      data={faneSager}
      columns={kolonner}
      getRowId={(row) => row.skoleskifter_id}
      compact
      stickyFirstColumn
      stickyheader
      storagekey={filterkey}
      bind:filteredCount
      alwaysEditable={kanRedigere}
      drafts={gemmer}
      isRowEditable={(row) => row.status_tekst !== "Afsluttet"}
      onCellChange={aendrCelle}
      emptyMessage="Ingen sager i denne fane"
    />
  </div>

</section>
