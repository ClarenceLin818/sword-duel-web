// Does a big enemy move like somebody with weight behind him? Every attack of every one against the targets of the heavy weapon guide (Clarence's clips of 27 Dec 2026).
// Brought in from the check the orc and the paladin were built with; now for all. Reads the moves, changes nothing. tools/census.mjs holds the counts.
//   node tools/heavy.mjs                everybody        node tools/heavy.mjs troll   only these        --json  as data
// A value with ! misses its target.
import { fileURLToPath } from 'node:url'; import { filesOf, urlOf } from './scripts.mjs';
import { fetchAllScripts } from '../js/definitions/catalog.js'; import { loadWeapons } from '../js/rules/sim.js'; import { BOSSES } from '../js/engines/bosses.js'; import { MOBS } from '../js/engines/mobs.js';
await fetchAllScripts(); loadWeapons();
const DT=1/120, deg=180/Math.PI;
// Who hits with his own hands or claws: no shaft to turn and no edge to roll.
const BARE=['sumo','scoutmaster','witch'];
// Whose weapon is round: there is no edge that could roll.
const ROUND=['toast'];
const sub=(a,b) => a.map((v,i) => v-b[i]), add=(a,b,k=1) => a.map((v,i) => v+b[i]*k), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.hypot(...a), unit=a => { const l=len(a)||1; return a.map(v => v/l); };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], ang=(a,b) => Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*deg;
// Turns v with the smallest turn that takes direction a to direction b: what the edge would do if the shaft moved without rolling.
const carry=(v,a,b) => { const ax=cross(a,b), s=len(ax), c=dot(a,b); if (s<1e-9) return v; const k=ax.map(x => x/s); return add(add(v.map(x => x*c),cross(k,v),s),k,dot(k,v)*(1-c)); };
const yawOf=b => Math.atan2(b.z[0],b.z[2])*deg, wrap=d => ((d+540)%360)-180;
// The bone that each weapon is, by the name of its line in sticks.
const BONE={ r:['stick_r','sword_r','katana','sword','hammer','hand_r','fore_r'], l:['stick_l','sword_l','wakizashi','hand_l','fore_l'] };

// Targets. Light = moves that land before 0.55 s. The head of the orc's axe is slower than a hammer or a spear has to be.
const targets=id => ({ head:id==='orc'?50:42, turn:15, ramp:.18, rampLight:.12, hold:.15, chest:320, spin:450, spinWhirl:660, slide:.15, roll:240, elbow:150, lead:.05, atShare:.7 });

async function check(B, rows) {
  const K=B.kit, id=K.id, M=await import(urlOf(`${filesOf(id)}-moves`)), T=targets(id), S=M.BODY_SCALE||1;
  for (const [move,m] of Object.entries(K.M)) { if (!m.hits?.length||!m.total) continue;
    const h=m.hits[0], last=m.hits.at(-1), n=Math.round(m.total/DT), F=[];
    const names=Object.keys(K.sticks(M.bossPose(m,0))).filter(k => k!=='hoof'), by=h.by==='both'?'r':names.includes(h.by)?h.by:names[0];
    for (let i=0;i<=n;i++) { const t=i*DT, q=M.bossPose(m,t), L=M.bossBones(q), L0=M.bossBones({ ...q, spin:0 }), [a,b]=K.sticks(q)[by], w=L[by]||BONE[by]?.map(k => L[k]).find(Boolean);
      const go=m.go&&M.valueAlong?M.valueAlong(m.go,t)*(m.leap?4:1):0, tip=add(b,[0,0,go]), foot=k => { const f=L['foot_'+k]; if (!f) return null; const p=f.at.map(v => v*S); return [p[0],p[1]-M.BODY_SIZES.ankle*S,p[2]+go]; };
      F.push({ t, q, tip, dir:unit(sub(b,a)), edge:w?.z, chest:L0.chest&&yawOf(L0.chest), hips:L0.pelvis&&yawOf(L0.pelvis), spin:q.spin||0, fr:foot('r'), fl:foot('l') }); }
    const v=[0], turn=[0], roll=[0], chest=[0], hips=[0], spin=[0]; let slide=0, elbow=0;
    for (let i=1;i<=n;i++) { const a=F[i-1], b=F[i]; v.push(len(sub(b.tip,a.tip))/DT); turn.push(ang(a.dir,b.dir)*2); // degrees per 1/60 s
      roll.push(a.edge&&b.edge?ang(unit(carry(a.edge,a.dir,b.dir)),b.edge)/DT:0); chest.push(a.chest==null?0:Math.abs(wrap(b.chest-a.chest))/DT); hips.push(a.hips==null?0:Math.abs(wrap(b.hips-a.hips))/DT); spin.push(Math.abs(b.spin-a.spin)/DT);
      for (const k of ['fr','fl']) if (a[k]&&b[k]&&a[k][1]<.036&&b[k][1]<.036) slide+=Math.hypot(b[k][0]-a[k][0],b[k][2]-a[k][2]);
      if (b.q.er!=null) elbow=Math.max(elbow,Math.abs(b.q.er-a.q.er)/DT,Math.abs(b.q.el-a.q.el)/DT); }
    const top=a => { let j=0; a.forEach((x,i) => { if (x>a[j]) j=i; }); return j; }, iv=top(v), vmax=v[iv];
    let i0=iv; while (i0>0&&v[i0]>.2*vmax) i0--;
    let hold=0, cur=0, begun=false; for (let i=1;i<v.length&&i*DT<h.at;i++) { if (v[i]>2) begun=true; if (begun&&v[i]<.3) { cur+=DT; hold=Math.max(hold,cur); } else cur=0; }
    const near=(a, from, to) => { let j=Math.max(1,Math.round(from/DT)); for (let i=j;i<=Math.min(n,Math.round(to/DT));i++) if (a[i]>a[j]) j=i; return j; };
    // swung: a blow with the weapon, not with the body, a ring on the ground or something that flies
    const swung=!['body','none'].includes(h.by)&&!h.ring, win=[Math.max(0,h.at-.5),Math.min(m.total,h.end+.1)], lead=(near(chest,...win)-near(hips,...win))*DT, light=h.at<.55;
    const vals={ head:vmax, top:iv*DT, at:v[Math.min(n,Math.round(h.at/DT))], ramp:(iv-i0)*DT, hold, shaft:Math.max(...turn), roll:Math.max(...roll), chest:Math.max(...chest), lead, spin:Math.max(...spin), slide, elbow };
    const miss={ head:swung&&vmax>T.head, top:swung&&(vals.top<h.at-.03||vals.top>last.end+.02), at:swung&&vals.at<T.atShare*Math.min(vmax,T.head), ramp:swung&&vals.ramp<(light?T.rampLight:T.ramp),
      hold:hold>T.hold, shaft:!BARE.includes(id)&&vals.shaft>T.turn, roll:!BARE.includes(id)&&!ROUND.includes(id)&&vals.roll>T.roll, chest:vals.chest>T.chest, lead:vals.chest>60&&lead<T.lead, spin:vals.spin>(move==='whirl'?T.spinWhirl:T.spin), slide:slide>T.slide, elbow:elbow>T.elbow };
    rows.push({ who:id, move, vals, miss:Object.keys(miss).filter(k => miss[k]) }); }
}

export async function heavy(only=[]) {
  const rows=[];
  for (const B of new Map([...BOSSES,...MOBS].filter(b => b.kit?.sticks).map(b => [b.kit.id,b])).values()) if (!only.length||only.includes(B.kit.id)) await check(B,rows);
  return rows;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2), rows=await heavy(args.filter(a => !a.startsWith('--')));
  if (args.includes('--json')) console.log(JSON.stringify(rows));
  else console.table(rows.map(o => ({ who:o.who, move:o.move, ...Object.fromEntries(Object.entries(o.vals).map(([k,v]) => [k,v.toFixed(v<10?2:0)+(o.miss.includes(k)?'!':'')])) })));
}
