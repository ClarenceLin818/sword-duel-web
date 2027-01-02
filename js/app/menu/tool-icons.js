// The pictures of the shotgun and the spin attack, on the fight screen and in the inventory.
// The shotgun beside your bars, as Sekiro shows its tools: what it is, the button, that it never runs out, and how long it still takes to
// be ready.
export const GUN_ICON =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-32 32 32)"><path class="w" d="M1 34l13-7h9v11h-6L5 47z"/>' +
  '<path class="m" d="M19 23h14v14H19z"/><path class="s" d="M32 23h26v5.5H32z"/><path class="d" d="M32 29.5h26V35H32z"/>' +
  '<path class="w" d="M34 35h13v5H36z"/><path class="g" d="M56 21.5h5v15h-5z"/><path class="g" d="M23 37h7v2h-5v5h-2z"/></g></svg>';
export const SPIN_ICON =
  '<svg viewBox="0 0 64 64" aria-hidden="true">' +
  [0, 120, 240]
    .map(angle => `<path class="m" transform="rotate(${angle} 32 32)" d="M29 26C30 12 42 4 58 9 47 12 42 19 38 30z"/>`)
    .join('') +
  '<circle class="g" cx="32" cy="32" r="6"/></svg>';
