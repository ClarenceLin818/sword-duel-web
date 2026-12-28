// The map of Scout Island and of Orc Canyon, on its own page of the menu, and the minimap at the top left. Asked for by Clarence.
// Both draw on a picture of the level from straight above, made by tools/level-maps.html, and show only the players and the places, never the enemies.

// The part of a level that its picture shows, in metres: its corner, how wide and how high. DOTS: how many pixels a metre has.
export const PICTURES={ isle:{ x:-12, z:-22, w:305, h:122 }, canyon:{ x:-22, z:-60, w:314, h:108 } }, DOTS=6;
export const MINI={ sees:32 }; // how many metres the minimap shows in every direction
const INK='#2b2636', CREAM='#f4e8cf', FONT='Rubik,sans-serif';

const upper=t => t[0].toUpperCase()+t.slice(1);
// The places with a name: where one starts, the campfires, what takes one to the boss, and his arena.
export function places(L, land) {
  const { at }=land, spot=(kind, name, p) => ({ kind, name, x:at(...p)[0], z:at(...p)[1] });
  return [spot('start',upper(L.start),land.SPAWN.at),...land.FIRES.map(f => spot('fire',f.name,f.at)),spot('ride',upper(L.ride),land.CANNON.at),spot('boss',L.boss,land.BOSS.at)]; }
// Where someone is and which way he faces. In the air between the two islands that is not in his place in the rules.
export function whereIs(land, f) { const t=f.shot-land.SHOT.load; if (!(f.shot>=0&&t>0)) return { x:f.x, z:f.z, face:f.face }; const [x,,z]=land.flight(t); return { x, z, face:Math.PI/2 }; }
// Where a place is on the minimap, in metres to the right of its middle and down from it, when up is the direction the player looks in. rim: it is further away than the minimap shows, and is moved to the edge.
export function turned(p, me, dir, most=MINI.sees) {
  const x=p.x-me.x, z=p.z-me.z, s=Math.sin(dir), c=Math.cos(dir), right=-x*c+z*s, down=-x*s-z*c, d=Math.hypot(right,down), k=d>most?most/d:1; return { right:right*k, down:down*k, rim:d>most }; }
// How the big map lies in a space of W by H: how many of its units a metre has, and where the corner of the picture is. In a high, narrow space only a part fits, with the player in it.
export function laid(P, W, H, me) {
  const all=Math.min(W/P.w,H/P.h), tall=Math.min(H/P.h,2.6*W/P.w), k=tall>all*1.5?tall:all, along=(size, room, at) => size<=room?(room-size)/2:Math.min(0,Math.max(room-size,room/2-at)); return { k, left:along(P.w*k,W,(me.x-P.x)*k), top:along(P.h*k,H,(me.z-P.z)*k) }; }

const pictures={}; const picture=id => { if (!pictures[id]) { const i=pictures[id]=new Image(); i.src=`img/level-${id}.jpg`; } const i=pictures[id]; return i.complete&&i.naturalWidth?i:null; };
// Gets a canvas ready for drawing in its own units, however large it is on the screen.
function begin(cv) { const r=cv.getBoundingClientRect(), W=cv.clientWidth, H=cv.clientHeight, s=r.width/W*Math.min(2,devicePixelRatio||1), w=Math.round(W*s), h=Math.round(H*s); if (!w||!h) return null; if (cv.width!==w||cv.height!==h) { cv.width=w; cv.height=h; } const c=cv.getContext('2d'); c.setTransform(s,0,0,s,0,0); c.clearRect(0,0,W,H); c.lineJoin='round'; return { c, W, H }; }
const shape=(c, fill, path, wide=5) => { c.beginPath(); path(); c.closePath(); c.strokeStyle=INK; c.lineWidth=wide; c.stroke(); c.fillStyle=fill; c.fill(); };
const poly=(c, pts) => pts.forEach(([x,y],i) => i?c.lineTo(x,y):c.moveTo(x,y));
// An arrow that points up, turned by a, for whoever this screen belongs to.
const arrow=(c, x, y, a, size, colour) => { c.save(); c.translate(x,y); c.rotate(a); c.scale(size,size); const p=[[0,-1.25],[.95,1],[0,.5],[-.95,1]]; c.beginPath(); poly(c,p); c.closePath(); c.strokeStyle=INK; c.lineWidth=.85; c.stroke(); c.strokeStyle='#fff'; c.lineWidth=.4; c.stroke(); c.fillStyle=colour; c.fill(); c.restore(); };
const dot=(c, x, y, r, colour, down) => { c.globalAlpha=down?.55:1; shape(c,'#fff',() => c.arc(x,y,r+2,0,7),4); c.beginPath(); c.arc(x,y,r,0,7); c.fillStyle=colour; c.fill(); if (down) { c.beginPath(); c.moveTo(x-r*.55,y-r*.55); c.lineTo(x+r*.55,y+r*.55); c.moveTo(x+r*.55,y-r*.55); c.lineTo(x-r*.55,y+r*.55); c.strokeStyle='#fff'; c.lineWidth=3; c.stroke(); } c.globalAlpha=1; };
const SIGNS={
  start:(c, x, y, r) => shape(c,CREAM,() => poly(c,[[x-r*.7,y-r],[x+r,y-r*.45],[x-r*.3,y+r*.1],[x-r*.3,y+r],[x-r*.7,y+r]])),
  fire:(c, x, y, r) => { shape(c,'#ff8a2b',() => { c.moveTo(x,y-r*1.15); c.quadraticCurveTo(x+r*1.25,y+r*.1,x+r*.65,y+r*.8); c.quadraticCurveTo(x,y+r*1.25,x-r*.65,y+r*.8); c.quadraticCurveTo(x-r*1.25,y+r*.1,x,y-r*1.15); }); c.beginPath(); c.arc(x,y+r*.45,r*.35,0,7); c.fillStyle='#ffe27a'; c.fill(); },
  ride:(c, x, y, r) => shape(c,'#ffc93c',() => poly(c,[...Array(10)].map((_,i) => { const a=i*Math.PI/5, q=i%2?r*.55:r*1.2; return [x+Math.sin(a)*q,y-Math.cos(a)*q]; }))),
  boss:(c, x, y, r) => { shape(c,'#d8412f',() => c.arc(x,y,r,0,7)); c.fillStyle='#fff'; for (const e of [-1,1]) { c.beginPath(); poly(c,[[x+e*r*.65,y-r*.35],[x+e*r*.12,y-r*.02],[x+e*r*.6,y+r*.12]]); c.fill(); } c.fillRect(x-r*.4,y+r*.4,r*.8,r*.18); } };
// The gates of the shortcut in Orc Canyon, as long as they are shut.
const gates=(c, sim) => { const L=sim.land; if (!L.GATES||sim.through) return; for (const { at:[x,z], dir:[u,w] } of L.GATES) { c.beginPath(); c.moveTo(x-w*2.6,z+u*2.6); c.lineTo(x+w*2.6,z-u*2.6); c.strokeStyle=INK; c.lineWidth=1.7; c.stroke(); c.strokeStyle='#e9b44c'; c.lineWidth=.8; c.stroke(); } };
const ground=(c, id, P, sim) => { const i=picture(id); if (i) c.drawImage(i,P.x,P.z,P.w,P.h); gates(c,sim); };

// The big map. mates: the numbers of the friends, colour(i): the colour of fighter i.
export function drawMap(cv, G, colour) {
  const b=begin(cv); if (!b) return; const { c, W, H }=b, sim=G.sim, land=sim.land, id=G.land.id, P=PICTURES[id], f=sim.s.f, me=whereIs(land,f[G.me]), { k, left, top }=laid(P,W,H,me), X=x => left+(x-P.x)*k, Y=z => top+(z-P.z)*k;
  c.save(); c.translate(left-P.x*k,top-P.z*k); c.scale(k,k); ground(c,id,P,sim); c.restore();
  const taken=[], label=(t, x, y, size, fill) => { c.font=`700 ${size}px ${FONT}`; c.textAlign='center'; c.textBaseline='middle'; const w=c.measureText(t).width+8, h=size*1.15; x=Math.min(W-w/2,Math.max(w/2,x)); const hits=() => taken.find(q => Math.abs(q.x-x)<(q.w+w)/2&&Math.abs(q.y-y)<(q.h+h)/2); for (let n=0,q;n<8&&(q=hits());n++) y=q.y+(q.h+h)/2+1; taken.push({ x, y, w, h }); c.strokeStyle=INK; c.lineWidth=size*.32; c.strokeText(t,x,y); c.fillStyle=fill; c.fillText(t,x,y); };
  const spots=places(G.land,land); for (const p of spots) SIGNS[p.kind](c,X(p.x),Y(p.z),p.kind==='boss'?15:12);
  const mates=G.mates.map(i => ({ i, down:f[i].state==='dead', ...whereIs(land,f[i]) })); for (const p of [...mates,me]) taken.push({ x:X(p.x), y:Y(p.z), w:30, h:30 });
  for (const m of mates) dot(c,X(m.x),Y(m.z),9,colour(m.i),m.down); arrow(c,X(me.x),Y(me.z),Math.PI-me.face,15,colour(G.me));
  for (const p of spots) if (X(p.x)>0&&X(p.x)<W) label(p.name,X(p.x),Y(p.z)+28,20,CREAM); for (const m of mates) if (X(m.x)>0&&X(m.x)<W) label(G.nameOf(m.i),X(m.x),Y(m.z)+24,19,'#fff'); }

// The minimap. dir: the way the player's camera looks, which is always up here. key: the button that opens the big map, shown at the edge.
export function drawMini(cv, G, dir, colour, key='') {
  const b=begin(cv); if (!b) return; const { c, W }=b, r=W/2, edge=r-5, k=edge/MINI.sees, sim=G.sim, land=sim.land, id=G.land.id, f=sim.s.f, me=whereIs(land,f[G.me]);
  c.save(); c.beginPath(); c.arc(r,r,edge,0,7); c.clip(); c.fillStyle=id==='isle'?'#1d86ae':'#c98b62'; c.fillRect(0,0,W,W); c.translate(r,r); c.scale(k,k); c.rotate(dir-Math.PI); c.translate(-me.x,-me.z); ground(c,id,PICTURES[id],sim); c.restore();
  c.beginPath(); c.arc(r,r,edge,0,7); c.strokeStyle=INK; c.lineWidth=8; c.stroke(); c.strokeStyle=CREAM; c.lineWidth=2.5; c.stroke();
  // What is too far away waits at the edge if it matters: the way to the boss, and friends.
  const put=(p, size, draw) => { const q=turned(p,me,dir,(edge-size)/k); return draw(r+q.right*k,r+q.down*k,q.rim); }, s=Math.max(8,W/18), top=f[G.me].top;
  for (const p of places(G.land,land)) if (p.kind!=='boss') put(p,s,(x,y,rim) => { if (!rim||p.kind==='ride'&&!top) SIGNS[p.kind](c,x,y,s); });
  for (const i of G.mates) put(whereIs(land,f[i]),s,(x,y) => dot(c,x,y,s*.75,colour(i),f[i].state==='dead'));
  arrow(c,r,r,dir-me.face,s*1.15,colour(G.me));
  if (key) { c.font=`700 18px ${FONT}`; c.textAlign='center'; c.textBaseline='middle'; const w=Math.max(26,c.measureText(key).width+14), x=W-w/2-2, y=W-16; c.fillStyle=INK; c.fillRect(x-w/2-2,y-15,w+4,30); c.fillStyle=CREAM; c.fillRect(x-w/2,y-13,w,26); c.fillStyle=INK; c.fillText(key,x,y+1); } }
