/**
 * A Svelte action for a popup that closes on a press outside it or on Escape
 * (R31): `<div use:lukudenfor={() => (aaben = false)}>` around the button and
 * the popup. A press inside, the button included, leaves it to the popup's
 * own handlers, so the button still toggles it.
 *
 * On pointerdown, not click: a press can change what is inside the popup (in
 * the column picker a tick moves the column to the other list), so by the
 * time of the click the element pressed may be gone from it, and the popup
 * would take the click for one outside. Listened for in the capture phase,
 * so a handler that stops the event further down cannot keep the popup open.
 */
export function lukudenfor(node: HTMLElement, luk: () => void) {
  let aktuel = luk;

  function vedtryk(e: PointerEvent) {
    if (e.target instanceof Node && !node.contains(e.target)) aktuel();
  }

  function vedtast(e: KeyboardEvent) {
    if (e.key === "Escape") aktuel();
  }

  document.addEventListener("pointerdown", vedtryk, true);
  document.addEventListener("keydown", vedtast);

  return {
    update(ny: () => void) {
      aktuel = ny;
    },
    destroy() {
      document.removeEventListener("pointerdown", vedtryk, true);
      document.removeEventListener("keydown", vedtast);
    },
  };
}
