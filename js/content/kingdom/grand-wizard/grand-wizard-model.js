// The Grand Wizard's body: the Wizard's (wizard-model.js) in crimson, and on top of it what shows his rank: a crown on his hood, a high collar, shoulder pieces and a longer beard.
import { PARTS as BASE, PAINT as BLUE, FURY } from '../wizard/wizard-model.js';
import { build } from '../../../engines/large-body-kit.js';
export { FURY };
export const PAINT={ ...BLUE, robe:'#B3242C', robe2:'#951B26', deep:'#7A1420', deep2:'#64101B', lining:'#2C0A12', cream:'#2B2230', leather:'#3F2A2E', leather2:'#2B1C20', beard:'#F4F5FA', beard2:'#CDD2E2', wood:'#4A3440', wood2:'#35242F', crystal:'#8FD0FF', crystal2:'#5B8CFF', crystal3:'#E6F6FF', gem:'#5BB8FF', gem2:'#BFE6FF' };
export const PARTS=[...BASE,...build(({ part, loft, ring, box, disc, cone, tube, facing }) => {
  // the crown sits on the hood: a band, seven points, the one in front the highest, and a blue stone
  part('head'); { const y=.330, back=-.030, rx=.190, rz=.196, N=14, at=(i,r,h) => { const a=i/N*2*Math.PI+Math.PI/2; return [Math.cos(a)*rx*r,y+h-.030*Math.sin(a),back+Math.sin(a)*rz*r]; };
    for (let i=0;i<N;i++) { const [a,b,c,d]=[at(i,1.03,0),at(i+1,1.03,0),at(i+1,1.10,.062),at(i,1.10,.062)], [e,f,g,h]=[at(i,.94,0),at(i+1,.94,0),at(i+1,1.02,.062),at(i,1.02,.062)], out=[a[0],0,a[2]-back], inn=out.map(v => -v);
      facing(a,b,c,out,i%2?'gold':'gold2'); facing(a,c,d,out,i%2?'gold':'gold2'); facing(e,f,g,inn,'gold2'); facing(e,g,h,inn,'gold2');
      if (i%2===0) { const high=i===0?.165:.115, p=at(i,1.17,high), l=at(i-.8,1.10,.060), r=at(i+.8,1.10,.060), l2=at(i-.8,1.02,.060), r2=at(i+.8,1.02,.060); facing(l,r,p,out,'gold'); facing(l2,r2,p,inn,'gold2'); facing(l,l2,p,[l[0]-r[0],0,l[2]-r[2]],'gold2'); facing(r,r2,p,[r[0]-l[0],0,r[2]-l[2]],'gold2'); } }
    disc(0,y+.012,back+rz*1.05,.026,.034,.022,'gem',6); disc(0,y+.012,back+rz*1.05+.020,.012,.016,.008,'gem2',6); }
  // a longer beard, tied with a gold ring
  loft([[-.400,.004,.006,.165],[-.330,.026,.020,.170],[-.255,.034,.026,.165],[-.150,.050,.034,.158]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),(i,k) => k%3?'beard':'beard2'); loft([[-.275,.040,.032,.166],[-.240,.042,.034,.165]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),'gold');
  // a high collar that stands up behind his head
  part('chest'); { const N=8, at=(i,r,h) => { const a=Math.PI*(1.02+.96*i/N); return [Math.cos(a)*(.185+r)*1.12,.30+h,Math.sin(a)*(.150+r)-.01]; }, tall=i => .20+.10*Math.sin(Math.PI*i/N)+(i%2?0:.035);
    for (let i=0;i<N;i++) { const [a,b,c,d]=[at(i,0,0),at(i+1,0,0),at(i+1,.085,tall(i+1)),at(i,.085,tall(i))], out=[a[0]+b[0],-.05,a[2]+b[2]], inn=out.map(v => -v), k=.014, up=p => [p[0]*1.02,p[1]+.020,p[2]*1.02];
      facing(a,b,c,out,i%2?'robe':'robe2'); facing(a,c,d,out,i%2?'robe':'robe2'); const [e,f,g,h]=[a,b,c,d].map(p => [p[0]*(1-k*4),p[1],p[2]*(1-k*4)]); facing(e,f,g,inn,'lining'); facing(e,g,h,inn,'lining'); facing(d,c,up(c),out,'gold'); facing(d,up(c),up(d),out,'gold'); facing(h,g,up(c),inn,'gold2'); facing(h,up(c),up(d),inn,'gold2'); } }
  // shoulder pieces in three gold-edged layers, each with a spike
  for (const s of [-1,1]) { for (const [x,y,w,d,col] of [[.170,.290,.090,.120,'gold'],[.215,.262,.085,.128,'deep'],[.255,.228,.075,.124,'gold2']]) loft([[-.030,1],[0,1.04],[.030,.72],[.045,.30]].map(([h,r]) => ring(w*r,d*r,y+h,s*x,-.004,8)),col); tube([[s*.215,.300,-.004,.026],[s*.262,.350,-.004,.016],[s*.285,.410,-.004,.003]],'gold',6); }
  // two long stoles with gold ends down the front of his cape
  for (const s of [-1,1]) { box(s*.092,.105,.168,.030,.110,.010,'gold',.2); box(s*.092,.108,.176,.021,.100,.008,'deep',.2); disc(s*.092,.040,.183,.016,.016,.008,'gem',6); }
  // a second pair of horns, turned a quarter, makes the head of his staff a cage
  part('staff','staff'); { const C=.87; for (const k of [-1,1]) tube([[0,C-.130,k*.012,.018],[0,C-.090,k*.078,.018],[0,C-.010,k*.112,.016],[0,C+.075,k*.092,.012],[0,C+.150,k*.040,.003]],(i) => i%2?'gold':'gold2',6); cone(0,C+.075,0,.018,.10,'crystal3',5); }
})];
