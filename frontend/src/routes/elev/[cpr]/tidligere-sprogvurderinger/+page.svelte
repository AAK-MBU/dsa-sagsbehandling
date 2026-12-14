<script lang="ts">
  import { DSA_KILDE } from "$lib/sprogvurderinger";
  import { dato } from "$lib/skolebegynder";

  /**
   * Tidligere sprogvurderinger (R30) — every language assessment of the
   * child, newest first: from Hjernen og Hjertet (the sprogvurderinger in
   * dagtilbud and at school start, delivered by a SAS job) and DSA's own
   * screenings on the child's cases (Q96). Periods with sprogstøtte are not
   * shown; the current one is in the student card.
   */
  export let data;

  const tekst = (v: string | null | undefined) => v || "—";
</script>


<div class="rounded-2xl overflow-hidden kort" style="border-left: 5px solid #2c7d90;">
  <h2 class="font-bold text-[15px] px-6 py-4 border-b border-gray-100" style="color: #1f5d6e;">Tidligere sprogvurderinger</h2>

  {#if !data.hentet}
    <p class="px-6 pt-5 text-[13px] text-red-700">Ikke alle sprogvurderinger kunne hentes. Listen kan være ufuldstændig.</p>
  {/if}

  {#if data.vurderinger.length === 0}
    <p class="px-6 py-5 text-[13px] text-gray-500">Ingen tidligere sprogvurderinger registreret.</p>
  {:else}
    <div class="overflow-x-auto">
      <table class="historik w-full border-collapse text-[13px]">
        <thead>
          <tr class="text-left text-gray-500 bg-gray-50">
            <th class="font-medium">Dato</th>
            <th class="font-medium">Kilde</th>
            <th class="font-medium">Vurdering</th>
            <th class="font-medium">Resultat</th>
          </tr>
        </thead>
        <tbody>
          {#each data.vurderinger as v}
            <tr>
              <td class="whitespace-nowrap">{v.dato ? dato(v.dato) : "—"}</td>
              <td class="whitespace-nowrap">
                {#if v.kilde === DSA_KILDE}
                  <span class="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-dsa-100 text-dsa-800">DSA</span>
                {:else}
                  {v.kilde}
                {/if}
              </td>
              <td>{tekst(v.materiale)}</td>
              <td>
                {tekst(v.resultat)}
                {#if v.detalje}<span class="block text-[12px] text-gray-500">{v.detalje}</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>


<style>
  .historik :global(th),
  .historik :global(td) {
    padding: 0.55rem 0.9rem;
  }
</style>
