<script lang="ts">
  import { onMount } from "svelte";

  import { gemvalg, laesvalg, valgmuligheder, type SagsforloebValg } from "$lib/sagsforloeb";

  /**
   * The filter at the top of Sagsforløb (R25), shared by every area's case
   * card: bind:valg and filter the list with filtrersagsforloeb. The choice is
   * read from the browser after mount (there is no storage on the server) and
   * written back on every change.
   */
  export let valg: SagsforloebValg = "alt";

  onMount(() => {
    valg = laesvalg();
  });

  function vaelg(ny: SagsforloebValg) {
    valg = ny;
    gemvalg(ny);
  }
</script>

<div class="inline-flex rounded border border-gray-300 overflow-hidden text-[11px]" role="group" aria-label="Vis i Sagsforløb">
  {#each valgmuligheder as v, i}
    <button
      type="button"
      aria-pressed={valg === v.vaerdi}
      class="px-2 py-0.5 font-medium transition-colors {i > 0 ? 'border-l border-gray-300' : ''} {valg === v.vaerdi
        ? 'bg-dsa-800 text-white'
        : 'bg-white text-gray-600 hover:bg-gray-50'}"
      on:click={() => vaelg(v.vaerdi)}
    >
      {v.tekst}
    </button>
  {/each}
</div>
