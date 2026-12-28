// Poison, for anything in the game that wants it. A bar fills with every dose and empties again when the player stays away from it. Only when it is full are they poisoned: then their health goes down bit by bit for a while.
// Poison never makes anybody flinch, never stops anything they do and never costs posture, and it can't be piled up: while it lasts, more of it does nothing.
// All numbers are here. They are ours, not confirmed by Clarence.
export const POISON={
  full:100,   // so much, and they are poisoned
  wait:2,     // seconds without a new dose before the bar starts to empty
  drain:20,   // how much it empties a second
  lasts:12,   // seconds a poisoning takes
  share:.02,  // how much of the most health they can have it costs, every second
  blocked:.5, // the share of a dose that gets past a block. A parry lets nothing through
};
// What a player has to remember. venom: how full the bar is. venomAt: seconds since the last dose. ill: seconds of the poisoning left, or 0. sick: how many times they have been poisoned.
export const healthy=() => ({ venom:0, venomAt:9, ill:0, sick:0 });
export const cure=p => { p.venom=0; p.venomAt=9; p.ill=0; };
// Gives them a dose. True if that was the one that poisoned them.
export function dose(p, much) {
  if (!(much>0)||p.ill>0) return false; p.venom=Math.min(POISON.full,p.venom+much); p.venomAt=0; if (p.venom<POISON.full-1e-9) return false;
  p.venom=0; p.ill=POISON.lasts; p.sick++; return true; }
// Time goes by, step seconds. Gives back how much health it costs them just now: once a second, so that every bite of it can be seen and heard. most: the most health they can have.
export function wears(p, step, most) {
  if (p.ill>0) { const was=p.ill; p.ill=Math.max(0,p.ill-step); if (p.ill<1e-6) p.ill=0; return Math.ceil(was-1e-6)!==Math.ceil(p.ill-1e-6)?most*POISON.share:0; }
  p.venomAt=Math.min(9,p.venomAt+step); if (p.venom>0&&p.venomAt>POISON.wait) p.venom=Math.max(0,p.venom-POISON.drain*step); return 0; }
// How full the bar is drawn, 0 to 1: how close they are to being poisoned, and then how much longer it lasts.
export const gauge=p => p.ill>0?p.ill/POISON.lasts:(p.venom||0)/POISON.full;
