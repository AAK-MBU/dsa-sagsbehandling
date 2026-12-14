<script lang="ts">
  import { flytkolonne, kanflytte, skiftkolonne } from "$lib/kolonnevaelger";
  import { lukudenfor } from "$lib/lukudenfor";

  /**
   * "Kolonner": the button and the column chooser under it, shared by the
   * overviews (R19 on skolebegynder, R28 on skoleskifter). Shown columns
   * first, in the grid's order, each with arrows to move it (R19); then the
   * hidden ones, in the page's order. It closes on its button, a press
   * outside it or Escape (R31).
   *
   * The page owns the choice: it passes the tab's list in `valgte` and gets
   * every change back through `onchange`, so it decides where it is
   * remembered.
   */

  /** Every column, in the page's own order. */
  export let alle: { key: string; label: string }[];
  /** The tab's shown columns, in the order shown. */
  export let valgte: string[];
  /** The tab's default, for "Standard". */
  export let standard: string[];
  /** Columns that stay first and cannot be moved (Navn). */
  export let faste: string[] = [];
  export let onchange: (valgte: string[]) => void;

  let vis = false;

  $: noegler = alle.map((k) => k.key);
  $: viste = valgte
    .map((key) => alle.find((k) => k.key === key))
    .filter((k): k is { key: string; label: string } => k !== undefined);
  $: skjulte = alle.filter((k) => !valgte.includes(k.key));
</script>

<div class="relative" use:lukudenfor={() => (vis = false)}>
  <button
    type="button"
    class="px-3 py-1.5 rounded-full text-[13px] font-medium bg-white border border-dsa-200 text-dsa-800 hover:bg-dsa-50"
    aria-expanded={vis}
    on:click={() => (vis = !vis)}
  >
    Kolonner ({viste.length})
  </button>

  {#if vis}
    <div class="absolute right-0 z-40 mt-2 w-80 max-h-[28rem] overflow-auto bg-white border border-gray-200 rounded-lg shadow-lg p-3">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-semibold text-gray-600 uppercase tracking-wider">Viste kolonner</span>
        <button type="button" class="text-xs text-dsa-700 hover:underline" on:click={() => onchange(standard)}>Standard</button>
      </div>
      {#each viste as k (k.key)}
        <div class="flex items-center gap-2 py-0.5 text-sm">
          <label class="flex items-center gap-2 py-0.5 flex-1 min-w-0 cursor-pointer">
            <input type="checkbox" checked on:change={() => onchange(skiftkolonne(valgte, k.key, noegler))} />
            <span class="truncate">{k.label}</span>
          </label>
          {#if faste.includes(k.key)}
            <span class="text-[11px] text-gray-400 pr-1" title="Navn står altid først, fordi den bliver stående, når tabellen scrolles til siden">Står først</span>
          {:else}
            <button
              type="button"
              class="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-dsa-50 hover:text-dsa-800 disabled:opacity-25 disabled:hover:bg-transparent"
              title="Flyt til venstre i tabellen"
              aria-label={`Flyt ${k.label} til venstre`}
              disabled={!kanflytte(valgte, k.key, -1, faste)}
              on:click={() => onchange(flytkolonne(valgte, k.key, -1, faste))}
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              class="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-dsa-50 hover:text-dsa-800 disabled:opacity-25 disabled:hover:bg-transparent"
              title="Flyt til højre i tabellen"
              aria-label={`Flyt ${k.label} til højre`}
              disabled={!kanflytte(valgte, k.key, 1, faste)}
              on:click={() => onchange(flytkolonne(valgte, k.key, 1, faste))}
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          {/if}
        </div>
      {/each}

      {#if skjulte.length > 0}
        <div class="mt-3 mb-1 pt-2 border-t border-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wider">Skjulte kolonner</div>
        {#each skjulte as k (k.key)}
          <label class="flex items-center gap-2 py-1 text-sm cursor-pointer">
            <input type="checkbox" checked={false} on:change={() => onchange(skiftkolonne(valgte, k.key, noegler))} />
            {k.label}
          </label>
        {/each}
      {/if}
    </div>
  {/if}
</div>
