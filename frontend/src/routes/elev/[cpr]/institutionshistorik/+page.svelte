<script lang="ts">
  import { erAabenPeriode } from "$lib/elevsag";
  import { dato } from "$lib/skolebegynder";

  /**
   * Institutionshistorik (R24) — the child's dagtilbud on top, from
   * Elev_Dagtilbudshistorik (KMD I2 via LIS), and its schools, classes and
   * district under it, from Elev_Skolehistorik. Both newest first; an open
   * period is the current one. Where a row came from is not shown (Q50).
   */
  export let data;

  $: dagtilbud = data.dagtilbudshistorik;
  $: skoler = data.skolehistorik;

  const tekst = (v: string | null | undefined) => v || "—";
  const skole = (navn: string | null, kode: number | null) => navn ?? (kode ? String(kode) : "—");
  const klasse = (r: any) => [r.elevklassetrin ? `${r.elevklassetrin} klasse` : null, r.klassebetegnelse].filter(Boolean).join(" · ") || "—";
</script>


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
    <div class="px-6 py-4 border-b border-gray-100">
      <h2 class="font-bold text-[15px]" style="color: #1f5d6e;">Dagtilbudshistorik</h2>
    </div>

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

  <div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #2c7d90;">
    <div class="px-6 py-4 border-b border-gray-100">
      <h2 class="font-bold text-[15px]" style="color: #1f5d6e;">Skolehistorik</h2>
    </div>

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


<style>
  .historik :global(th),
  .historik :global(td) {
    padding: 0.55rem 0.9rem;
  }
</style>
