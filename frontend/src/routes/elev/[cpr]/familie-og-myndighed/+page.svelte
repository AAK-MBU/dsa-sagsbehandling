<script lang="ts">
  import type { Soeskende } from "$lib/skoleskifter";
  import { formatCpr } from "$lib/tableColumnConfig";

  /**
   * Familie og myndighed — the child's custody holders and siblings, for
   * every area. Replaces the Søskende tab and the separate Forældremyndighed
   * page the header used to switch to.
   *
   * Siblings are children sharing a custody holder with this one (DSA has no
   * family register), each with their school and their cases in DSA. R6 adds
   * the søskendegaranti here.
   */
  export let data;

  // Field names follow befordringssystemet's view_ParentData.
  $: foraeldre = data.parents as any[];
  $: soeskende = data.soeskende as Soeskende[];

  // A protected parent's address is not shown — the protection is the reason
  // it is registered. The name stays: caseworkers need to know who it is.
  const adresse = (beskyttet: boolean | null, tekst: string | null) =>
    beskyttet ? "Beskyttet" : (tekst ?? "—");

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
      <p class="px-6 py-5 text-[13px] text-gray-500">Ingen søskende registreret (børn med samme forældremyndighedsindehaver).</p>
    {:else}
      <ul class="px-6 py-4 divide-y divide-gray-100 text-[13px]">
        {#each soeskende as s (s.cpr)}
          <li class="py-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <a href="/elev/{s.cpr}" class="font-semibold text-dsa-700 hover:underline">{s.adresseringsnavn ?? "—"}</a>
            <span class="font-mono text-gray-500">{formatCpr(s.cpr)}</span>
            <span class="text-gray-600">{s.skole_navn ?? "Ingen skole"}{s.elevklassetrin ? ` · ${s.elevklassetrin} klasse` : ""}</span>
            {#each s.sager as x}
              <span class="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[12px]">{x.beskrivelse}: {x.status_tekst}{x.skoletilbud ? ` · ${x.skoletilbud}` : ""}</span>
            {/each}
          </li>
        {/each}
      </ul>
    {/if}
  </div>

</div>
