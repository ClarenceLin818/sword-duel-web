// How does everybody hold his weapon? For every attack, and for how he stands and walks, as shares of his own arm length so that all sizes compare.
// The report "Natural weapon handling", approved by Clarence, 31 Dec 2026. It changes nothing; tools/census.mjs holds the counts.
//   node tools/hands.mjs                 everybody        node tools/hands.mjs orcaxe troll   only these        --json  as data
// Columns for each hand: neck: the nearest it comes to the base of the neck. ext: how stretched the arm is at the hit (1 = straight). elbow: the highest the elbow stands above the shoulder while the hand is below it.
// body: how deep a fist, a forearm or the weapon goes into the trunk or the head of whoever holds it, and for how long; the trunk is a capsule from the hips to the neck and the head a ball, in the sizes of the rule `body` in js/handling.js, a little less, so that touching doesn't count. swing: how fast an elbow goes round the line from shoulder to hand, degrees a second, and when.
// past: how far the weapon points on beyond the arms at the end of a chop, degrees (0: one line, below 0 it is still held back).
// wrist: the smallest angle between forearm and weapon (180 = in line, 90 = square, under 60 = folded back). free: a hand that is on no weapon; only neck and elbow of hands on a weapon count.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const here=f => new URL('../'+f,import.meta.url), read=f => fs.readFileSync(here(f),'utf8');
const copy=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'hands-')),'pose.mjs'); fs.writeFileSync(copy,read('js/pose.js').replace("'three'",`'${here('vendor/three.min.js')}'`).replaceAll(/'\.\/([\w-]+\.js)'/g,(_,f) => `'${here('js/'+f)}'`)+'\nexport { J };');
const { solve, J }=await import(pathToFileURL(copy)), { Vector3 }=await import(here('vendor/three.min.js')), { samplePose, EXTRA, MOVE_SETS, walkPose }=await import(here('js/moves.js')), S=await import(here('js/sim.js'));
const { BODY_SMALL, bodyOf }=await import(here('js/handling.js')), { needAll }=await import(here('js/catalog.js')); S.loadWeapons(); await needAll(); const { ARMS, WEAPON_IDS }=S;
const { MOBS }=await import(here('js/mobs.js')), { BOSSES }=await import(here('js/bosses.js'));
const add=(a,b,k=1) => a.map((v,i) => v+b[i]*k), sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.hypot(...a), unit=a => { const l=len(a)||1; return a.map(v => v/l); };
const angle=(a,b) => Math.acos(Math.max(-1,Math.min(1,dot(unit(a),unit(b)))))*180/Math.PI;
// A hand is on a weapon when it is nearer than this to its line, in the big enemy's own measure (his fist and the shaft are about that thick).
const ON=.16, STEP=1/60, PHASES=32;
// Who fights with his own hands or claws: there is no weapon to hold in line with the forearm.
const BARE=['sumo','scoutmaster','witch'];

// frames: [{ t, up, neck, sh, el, hand, on, dir }], each of the last four as { r, l }. dir: where the weapon in that hand points, or null.
function row(who, move, big, frames, hitAt, arm) {
  const o={ who, move, big };
  for (const s of ['r','l']) {
    const used=frames.filter(f => f.on[s]); if (!used.length) { o[s]=null; continue; }
    let neck=9, elbow=-9, wrist=180;
    for (const f of used) { neck=Math.min(neck,len(sub(f.hand[s],f.neck))/arm); if (f.hand[s][f.up]<f.sh[s][f.up]) elbow=Math.max(elbow,(f.el[s][f.up]-f.sh[s][f.up])/arm); if (f.dir[s]&&!BARE.includes(who)) wrist=Math.min(wrist,180-angle(sub(f.hand[s],f.el[s]),f.dir[s])); }
    let ext=null, held=false; if (hitAt!=null) { const h=frames.reduce((a,f) => Math.abs(f.t-hitAt)<Math.abs(a.t-hitAt)?f:a); held=h.on[s]; ext=len(sub(h.hand[s],h.sh[s]))/arm; }
    o[s]={ neck, elbow, wrist, ext:held?ext:null, held:used.length/frames.length };
  }
  o.body=bodily(frames,arm); o.past=null; if (hitAt!=null&&!frames[0].low) for (const f of frames) { if (f.t<hitAt||!f.edge||!f.dir.r) continue; const y=f.on.l?sub(f.hand.r.map((v,i) => (v+f.hand.l[i])/2),f.sh.r.map((v,i) => (v+f.sh.l[i])/2)):sub(f.hand.r,f.sh.r), d=unit(f.dir.r), e=unit(f.edge); if (d[f.up]>-.25||e[f.up]>-.5) continue; o.past=Math.max(o.past??-99,Math.atan2(-dot(y,e),dot(y,d))*180/Math.PI); }
  o.free=['r','l'].filter(s => !o[s]||o[s].held<.5).join('');
  return o;
}

// The players and the enemies of their size: one skeleton, posed by js/pose.js.
function small(who, id, rows) {
  const arm=56*1.06, type=ARMS[id].type, W=type==='sword'?{ walkPose }:MOVE_SETS[type];
  const frame=(t, q, clip) => { const r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0]; const B=solve(q), P=k => { const v=J[k].clone().multiplyScalar(1.06).applyMatrix4(B[k]); return [v.x,v.y,v.z]; };
    const on={ r:!clip?.left, l:(q.lw??1)>.5||!!q.ld }, along=m => { if (!m) return null; const a=new Vector3(0,0,0).applyMatrix4(m), b=new Vector3(0,1,0).applyMatrix4(m); return [b.x-a.x,b.y-a.y,b.z-a.z]; };
    const V3=(m,x,y) => { const a=new Vector3(x,y,0).applyMatrix4(m); return [a.x,a.y,a.z]; }, long=type==='spear'?150:95;
    return { t, up:2, ...PROXY.small(B), low:type==='spear', segs:[B.w,B.w2].filter(Boolean).map(m => [V3(m,0,-18),V3(m,0,long)]), edge:sub(V3(B.w,1,0),V3(B.w,0,0)), lw:q.lw??1, neck:P('neck_01'), sh:{ r:P('upperarm_r'), l:P('upperarm_l') }, el:{ r:P('lowerarm_r'), l:P('lowerarm_l') }, hand:{ r:P('hand_r'), l:P('hand_l') }, on, dir:{ r:along(B.w), l:along(B.w2||B.w) } }; };
  for (const [mv,m] of Object.entries(ARMS[id].M)) { if (m.punch||['punch','punchR','punchL','grab','hold','throw'].includes(mv)) continue; const clip=EXTRA[m.clip], sp=m.speed||1, frames=[];
    for (let t=0;t<=m.end+1e-6;t+=STEP) frames.push(frame(t,samplePose(m.clip,t*sp),clip));
    rows.push(row(who,mv,false,frames,m.hit,arm)); }
  if (W?.walkPose) {
    rows.push(row(who,'rest',false,[0,1].map(relax => frame(0,W.walkPose(0,0,0,relax,0))),null,arm));
    rows.push(row(who,'walk',false,Array.from({ length:PHASES },(_,i) => frame(i,W.walkPose(i/PHASES,0,1.6,0,0))),null,arm));
  }
}

// The big enemies: each places his own bones in his js/<id>-moves.js.
async function giant(B, rows) {
  const K=B.kit, M=await import(here(`js/${K.id==='toast'?'boss':K.id}-moves.js`)), B0=M.BODY, S1=M.SCALE||1, arm=(B0.upper?.length?B0.arm:B0.upper??B0.arm)+B0.fore;
  const frame=(t, q) => { const L=M.bossBones(q), hand=k => add(L['fore_'+k].at,L['fore_'+k].y,B0.fore), H={ r:hand('r'), l:hand('l') };
    const sticks=Object.entries(K.sticks(q)).filter(([k]) => k!=='hoof').map(([,[a,b]]) => [a.map(v => v/S1),b.map(v => v/S1)]), on={}, dir={};
    for (const s of ['r','l']) { let best=ON; on[s]=false; dir[s]=null; for (const [a,b] of sticks) { const d=unit(sub(b,a)), from=add(a,d,-(B0.butt||0)), ab=sub(b,from), u=Math.max(0,Math.min(1,dot(sub(H[s],from),ab)/(dot(ab,ab)||1))), off=len(sub(H[s],add(from,ab,u))); if (off<=best) { best=off; on[s]=true; dir[s]=d; } } }
    return { t, up:1, ...PROXY.big(B0,L), low:!!B0.quiver, segs:sticks, edge:(L.axe||L.log)?.z, neck:L.head.at, sh:{ r:L.arm_r.at, l:L.arm_l.at }, el:{ r:L.fore_r.at, l:L.fore_l.at }, hand:H, on, dir }; };
  for (const [mv,m] of Object.entries(K.M)) { if (!m.hits?.length) continue; const frames=[], end=m.hits.at(-1).end??m.hits.at(-1).at+.1;
    for (let t=0;t<=end+1e-6;t+=STEP) frames.push(frame(t,M.bossPose(m,t)));
    rows.push(row(K.id,mv,true,frames,m.hits[0].at,arm)); }
  if (K.clips?.guard) rows.push(row(K.id,'rest',true,[frame(0,M.bossPose(K.clips.guard,0))],null,arm));
  if (M.bossWalk) rows.push(row(K.id,'walk',true,Array.from({ length:PHASES },(_,i) => frame(i,M.bossWalk(i/PHASES,1,0,1,0,0,{ hot:false, vx:0, vz:0 }))),null,arm));
}

// What nobody's own weapon may go through: see `body` in js/handling.js.
const PROXY={ small:B => { const at=(k, v) => v.clone().multiplyScalar(1.06).applyMatrix4(B[k]).toArray(); return { trunk:[at('pelvis',J.pelvis),at('neck_01',J.neck_01)], ball:at('head',new Vector3(0,-1,142)), thick:BODY_SMALL.trunk*1.06, round:BODY_SMALL.head*1.06 }; },
  big:(S, L) => { const b=bodyOf(S,L); return b; } };
const segPt=(p, a, b) => { const ab=sub(b,a), u=Math.max(0,Math.min(1,dot(sub(p,a),ab)/(dot(ab,ab)||1))); return len(sub(p,add(a,ab,u))); }, segSeg=(a, b, c, d) => { let m=1e9; for (let i=0;i<=20;i++) m=Math.min(m,segPt(add(a,sub(b,a),i/20),c,d)); return m; };
function bodily(frames, arm) { const o={ fist:0, fore:0, trunk:0, head:0, secs:0, swing:0, swingAt:0 }, was={};
  for (const f of frames) { let in_=0; const [a,b]=f.trunk, T=f.thick*.9, H=f.round*.9, deep=(k, v) => { v/=arm; if (v>o[k]) o[k]=v; if (v>.02) in_=1; };
    for (const s of ['r','l']) { if (!f.on[s]) { was[s]=null; continue; } deep('fist',T-segPt(f.hand[s],a,b)); deep('fist',H-len(sub(f.hand[s],f.ball))); deep('fore',T*.8-segSeg(f.el[s],f.hand[s],a,b));
      const ax=unit(sub(f.hand[s],f.sh[s])), e=sub(f.el[s],f.sh[s]), off=sub(e,ax.map(v => v*dot(e,ax))); if (len(off)/arm<.12) { was[s]=null; continue; } const u=unit(off); if (was[s]) { const w=Math.max(0,angle(u,was[s].u)-angle(ax,was[s].ax))/STEP; if (w>o.swing) { o.swing=w; o.swingAt=f.t; } } was[s]={ u, ax }; }
    if (f.on.r||f.on.l) for (const [c,d] of f.segs) { deep('trunk',T-segSeg(c,d,a,b)); deep('head',H-segPt(f.ball,c,d)); } o.secs+=in_*STEP; }
  return o; }
export async function hands(only=[]) {
  const rows=[], want=id => !only.length||only.includes(id);
  for (const id of WEAPON_IDS) if (want(id)) small(id,id,rows);
  for (const m of MOBS.slice(1)) if (!m.kit?.sticks&&want(m.id)) small(m.id,new m.Sim({ practice:true, mob:m.id }).spec.arm,rows);
  for (const B of new Map([...BOSSES,...MOBS].filter(b => b.kit?.sticks).map(b => [b.kit.id,b])).values()) if (want(B.kit.id)) await giant(B,rows);
  return rows;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2), rows=await hands(args.filter(a => !a.startsWith('--')));
  if (args.includes('--json')) console.log(JSON.stringify(rows));
  else { const f=(x,n=2) => x==null||x===-9||x===9?'  -  ':x.toFixed(n).padStart(5), side=h => `${f(h?.neck)} ${f(h?.ext)} ${f(h?.elbow)} ${f(h?.wrist,0)}`;
    console.log('who          move          neckR  extR elbowR wristR | neckL  extL elbowL wristL  free | fist  fore trunk head  secs  swing at   past');
    for (const o of rows) console.log(`${o.who.padEnd(12)} ${o.move.padEnd(12)} ${side(o.r)} | ${side(o.l)}  ${o.free.padEnd(2)}   | ${['fist','fore','trunk','head','secs'].map(k => o.body[k]>.02?o.body[k].toFixed(2).padStart(5):'   . ').join('')} ${o.body.swing>900?o.body.swing.toFixed(0).padStart(6)+' '+o.body.swingAt.toFixed(2):'     .     '} ${o.past==null?'':o.past.toFixed(0)}`); }
}
