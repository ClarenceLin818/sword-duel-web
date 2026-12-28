// The camera's direction for which fighter f's attacks go this way, with this enemy about. The camera stands to the right of the fighter, so the two differ.
export const camera = (sim, f, foe, way) => { let best=way, off=9; for (let y=way;y<way+1.2;y+=.0005) { const d=Math.abs(sim.sight(f,foe,y)-way); if (d<off) { off=d; best=y; } } return best; };
