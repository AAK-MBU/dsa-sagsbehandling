<script lang="ts">
  import { langDato } from "$lib/dates";
  import { klasseTekst, type Soeskende } from "$lib/soeskende";
  import { formatCpr } from "$lib/tableColumnConfig";

  /**
   * Familie og myndighed — the child's custody holders and siblings, for
   * every area. Replaces the Søskende tab and the separate Forældremyndighed
   * page the header used to switch to.
   *
   * Siblings come from one source, borgerdata via SAS (R33): children who
   * share a parent with this one or live at the same address, whether or
   * not they have a case in DSA. Each with the school now, the school later
   * if the source has it, and their cases in DSA. R6 adds the
   * søskendegaranti here.
   */
  export let data;

  // Field names follow befordringssystemet's view_ParentData.
  $: foraeldre = data.parents as any[];
  $: soeskende = data.soeskende as Soeskende[];

  // A protected parent's address is not shown — the protection is the reason
  // it is registered. The name stays: caseworkers need to know who it is.
  const adresse = (beskyttet: boolean | null, tekst: string | null) =>
    beskyttet ? "Beskyttet" : (tekst ?? "—");

  // "Hasle Skole (1. august 2023 - Søskendegaranti)". Whatever the backend
  // does not send yet (R6) is left out: no start date, just the school; no
  // garanti answer, just the school and the date.
  const skoleDetaljer = (s: Soeskende) => {
    const dele = [
      langDato(s.skole_startdato),
      s.soeskendegaranti === true ? "Søskendegaranti" : s.soeskendegaranti === false ? "Ingen søskendegaranti" : ""
    ].filter(Boolean);
    return dele.length > 0 ? ` (${dele.join(" - ")})` : "";
  };

  // A BIT read through text(): false or 0. NULL (not registered) is not a
  // restriction. Same test as the warning in the layout.
  const maaIkkeVide = (f: any) =>
    f.maa_vide_barns_adresse !== null && f.maa_vide_barns_adresse !== undefined && !f.maa_vide_barns_adresse;
</script>


<div class="space-y-5">

  <div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #8a2b2b;">
    <div class="px-6 py-4 border-b border-gray-100">
      <h2 class="font-bold text-[15px]" style="color: #7a2626;">Forældremyndighedsindehavere</h2>
    </div>

    {#if foraeldre.length === 0}
      <p class="px-6 py-5 text-[13px] text-gray-500">Ingen forældremyndighedsindehavere registreret.</p>
    {:else}
      <div class="px-6 py-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 text-[13px]">
        {#each foraeldre as f, i}
          <div class="rounded-xl border border-gray-200 px-5 py-4">
            <p class="text-gray-500 text-xs mb-1">Forældremyndighed {i + 1}{f.relation ? ` · ${f.relation}` : ""}</p>
            <p class="font-semibold text-[14px]" style="color:#271347;">{f.adresseringsnavn ?? "—"}</p>
            <p class="font-mono text-gray-500">{formatCpr(f.cpr_foraelder)}</p>
            <p class="text-gray-600 mt-1">{adresse(f.navne_adresse_beskyttelse, f.adresse_tekst)}</p>
            {#if f.navne_adresse_beskyttelse}
              <p class="mt-2 inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-700">Navne- og adressebeskyttet</p>
            {/if}
            {#if maaIkkeVide(f)}
              <p class="mt-2 inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-700">Må ikke kende barnets adresse</p>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #8a2b2b;">
    <div class="px-6 py-4 border-b border-gray-100">
      <h2 class="font-bold text-[15px]" style="color: #7a2626;">Søskende</h2>
    </div>
    {#if soeskende.length === 0}
      <p class="px-6 py-5 text-[13px] text-gray-500">Ingen søskende registreret i borgerdata.</p>
    {:else}
      <!-- A table with headings, so an empty cell reads as "no school" and
           not as a stray word. Cases are one per line. Borders and padding
           come from the global td/th rules in app.css, as every table. -->
      <div class="px-6 py-4 overflow-x-auto">
        <table class="w-full text-[13px] text-left">
          <thead>
            <tr class="text-[12px] text-gray-500 bg-gray-50">
              <th class="font-semibold">Navn</th>
              <th class="font-semibold">CPR</th>
              <th class="font-semibold">Grundlag</th>
              <th class="font-semibold">Nuværende skole</th>
              <th class="font-semibold">Klasse</th>
              <th class="font-semibold">Kommende skole</th>
              <th class="font-semibold">Sager i DSA</th>
            </tr>
          </thead>
          <tbody>
            {#each soeskende as s (s.cpr)}
              <tr class="align-top">
                <td>
                  {#if s.har_elev}
                    <a href="/elev/{s.cpr}" class="font-semibold text-dsa-700 hover:underline">{s.adresseringsnavn ?? "—"}</a>
                  {:else}
                    <span class="font-semibold text-gray-800">{s.adresseringsnavn ?? "—"}</span>
                  {/if}
                  {#if s.navne_adresse_beskyttelse}
                    <span class="ml-1.5 inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-700">Navne- og adressebeskyttet</span>
                  {/if}
                </td>
                <td class="font-mono text-gray-500 whitespace-nowrap">{formatCpr(s.cpr)}</td>
                <td class="text-gray-700">{s.grundlag ?? "—"}</td>
                <td class="text-gray-700">
                  {#if s.skole_navn}{s.skole_navn}{skoleDetaljer(s)}{:else}—{/if}
                </td>
                <td class="text-gray-700 whitespace-nowrap">{klasseTekst(s.klassebetegnelse, s.elevklassetrin) || "—"}</td>
                <td class="text-gray-700">
                  {#if s.kommende_skole_navn}
                    {s.kommende_skole_navn}{#if klasseTekst(s.kommende_klassebetegnelse, s.kommende_klassetrin)}, {klasseTekst(s.kommende_klassebetegnelse, s.kommende_klassetrin)}{/if}
                    {#if s.kommende_startdato}<span class="block text-gray-500 text-xs">Fra {langDato(s.kommende_startdato)}{s.kommende_kilde && s.kommende_kilde !== "Borgerdata" ? ` · ${s.kommende_kilde.toLowerCase()}` : ""}</span>{/if}
                  {:else}—{/if}
                </td>
                <td class="text-gray-700">
                  {#each s.sager as x}
                    <div>{x.beskrivelse} · {x.status_tekst}{x.skoletilbud ? ` · ${x.skoletilbud}` : ""}</div>
                  {:else}
                    <span class="text-gray-400">Ingen</span>
                  {/each}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>

</div>
