<script lang="ts">
  import { onMount } from "svelte";

  import { erAabenPeriode } from "$lib/elevsag";
  import { dato } from "$lib/skolebegynder";

  /**
   * Institutionshistorik (R24) — the child's dagtilbud on top, from
   * Elev_Dagtilbudshistorik (KMD I2 via LIS), and its schools, classes and
   * district under it, from Elev_Skolehistorik. Both oldest first, so each
   * table reads as a timeline ending in the current (open) period. The API
   * sends them newest first, which other callers rely on; the page turns
   * them round. Where a row came from is not shown (Q50).
   *
   * Each table folds away with a click on its heading, to make room for the
   * other. The browser remembers it for every child, so a caseworker who
   * never reads the dagtilbud history folds it once.
   */
  export let data;

  type Tabel = "dagtilbud" | "skole";

  const FOLD_NOEGLE = "dsa.institutionshistorik.skjult.v1";

  let skjult: Record<Tabel, boolean> = { dagtilbud: false, skole: false };

  onMount(() => {
    try {
      const gemt = JSON.parse(localStorage.getItem(FOLD_NOEGLE) ?? "null");
      if (gemt) skjult = { dagtilbud: gemt.dagtilbud === true, skole: gemt.skole === true };
    } catch {
      // Storage unavailable: both tables start unfolded.
    }
  });

  function fold(tabel: Tabel) {
    skjult = { ...skjult, [tabel]: !skjult[tabel] };
    try {
      localStorage.setItem(FOLD_NOEGLE, JSON.stringify(skjult));
    } catch {
      // Not remembered; the fold still works on this page.
    }
  }

  const perioder = (n: number) => (n === 1 ? "1 periode" : `${n} perioder`);

  $: dagtilbud = [...data.dagtilbudshistorik].reverse();
  $: skoler = [...data.skolehistorik].reverse();

  const tekst = (v: string | null | undefined) => v || "—";
  const skole = (navn: string | null, kode: number | null) => navn ?? (kode ? String(kode) : "—");
  const klasse = (r: any) => [r.elevklassetrin ? `${r.elevklassetrin} klasse` : null, r.klassebetegnelse].filter(Boolean).join(" · ") || "—";
</script>


{#snippet overskrift(titel: string, tabel: Tabel, id: string, antal: number)}
  <h2 class="font-bold text-[15px] {skjult[tabel] ? '' : 'border-b border-gray-100'}" style="color: #1f5d6e;">
    <button
      type="button"
      class="w-full flex items-center gap-2 px-6 py-4 text-left hover:bg-gray-50 cursor-pointer"
      aria-expanded={!skjult[tabel]}
      aria-controls={id}
      title={skjult[tabel] ? "Vis rækkerne" : "Skjul rækkerne"}
      onclick={() => fold(tabel)}
    >
      <svg class="w-4 h-4 shrink-0 transition-transform {skjult[tabel] ? '-rotate-90' : ''}" style="color: #1f5d6e;" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z" clip-rule="evenodd" />
      </svg>
      <span>{titel}</span>
      {#if skjult[tabel] && data.hentet}
        <span class="text-[12px] font-normal text-gray-500">· skjult, {perioder(antal)}</span>
      {/if}
    </button>
  </h2>
{/snippet}


{#snippet periode(fra: string, til: string | null)}
  <td class="whitespace-nowrap">
    {dato(fra)} – {erAabenPeriode(til) ? "" : dato(til)}
    {#if erAabenPeriode(til)}
      <span class="ml-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-dsa-100 text-dsa-800">Nuværende</span>
    {/if}
  </td>
{/snippet}


<div class="space-y-6">
  <div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #2c7d90;">
    {@render overskrift("Dagtilbudshistorik", "dagtilbud", "dagtilbudshistorik", dagtilbud.length)}

    <div id="dagtilbudshistorik" hidden={skjult.dagtilbud}>
      {#if !data.hentet}
        <p class="px-6 py-5 text-[13px] text-red-700">Dagtilbudshistorikken kunne ikke hentes.</p>
      {:else if dagtilbud.length === 0}
        <p class="px-6 py-5 text-[13px] text-gray-500">Ingen dagtilbudshistorik registreret.</p>
      {:else}
        <div class="overflow-x-auto">
          <table class="historik w-full border-collapse text-[13px]">
            <thead>
              <tr class="text-left text-gray-500 bg-gray-50">
                <th class="font-medium">Periode</th>
                <th class="font-medium">Dagtilbud</th>
                <th class="font-medium">Afdeling</th>
                <th class="font-medium">Type</th>
              </tr>
            </thead>
            <tbody>
              {#each dagtilbud as r (r.dagtilbudshistorik_id)}
                <tr>
                  {@render periode(r.gyldig_fra, r.gyldig_til)}
                  <td>{tekst(r.dagtilbud)}</td>
                  <td>{tekst(r.afdeling)}</td>
                  <td>{tekst(r.dagtilbudstype)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  </div>

  <div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #2c7d90;">
    {@render overskrift("Skolehistorik", "skole", "skolehistorik", skoler.length)}

    <div id="skolehistorik" hidden={skjult.skole}>
      {#if !data.hentet}
        <p class="px-6 py-5 text-[13px] text-red-700">Skolehistorikken kunne ikke hentes.</p>
      {:else if skoler.length === 0}
        <p class="px-6 py-5 text-[13px] text-gray-500">Ingen skolehistorik registreret.</p>
      {:else}
        <div class="overflow-x-auto">
          <table class="historik w-full border-collapse text-[13px]">
            <thead>
              <tr class="text-left text-gray-500 bg-gray-50">
                <th class="font-medium">Periode</th>
                <th class="font-medium">Skole</th>
                <th class="font-medium">Klasse</th>
                <th class="font-medium">Distriktsskole</th>
              </tr>
            </thead>
            <tbody>
              {#each skoler as r (r.skolehistorik_id)}
                <tr>
                  {@render periode(r.gyldig_fra, r.gyldig_til)}
                  <td>{skole(r.skole_navn, r.skolekode)}</td>
                  <td>{klasse(r)}</td>
                  <td>{skole(r.distriktsskole, r.distriktsskolekode)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  </div>
</div>


<style>
  .historik :global(th),
  .historik :global(td) {
    padding: 0.55rem 0.9rem;
  }
</style>
