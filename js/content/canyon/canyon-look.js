// What Orc Canyon looks like: the orcs' things (orc-props.js), the colours of its ground, and what lies about on its walls and far away. The rules use it too, because what is drawn also stands in the way. No drawing here.
import { orcs, PAINT } from './orc-props.js';
import { along } from '../../engines/areas/area-props.js';
import { fortress, FORT_PAINT } from './fortress-props.js';
export const LOOK={ lacks:['storeys'], things:[orcs,fortress], paint:{ ...PAINT, ...FORT_PAINT, bank:{ hex:'#8A5239' } }, sea:'#c98b62', thin:['sage','sage2','rope'], haze:['#F0B98A',45,520], floor:'#8A5239', puffs:['#A47F78','#93716E'], dust:['#D9A57C','#B9774C'],
  soil:{ path:'#C08153', pad:'#B9774C', ring:'#96593A', side:'#A4694A', bank:'#8A5239', den:'#6E4A40', bands:['#8A4835','#753E30','#9A5539','#683629'], tops:['#985A3E','#8E5138','#A5834F'], low:'#C98A62', roof:['#6B4640','#5B3B39'] },
  // Along a road: pairs of torches and pikes, as far along it as the map says.
  road:(t, { p }, r) => { const at=u => along(p,u);
    for (const u of r.torches||[]) t.pair(...at(u)); for (const u of r.pikes||[]) { const [x,z,dx,dz]=at(u); for (const e of [-1,1]) t.pike(...t.beside(x,z,dx*e,dz*e,.6),-60*e,3.2,.8); } },
  // Loose things on the walls and beside the ways.
  scatter:(t, { land, box:[x0,z0] }) => { const { rr }=t, far=land.FAR-18, free=(x, z, m) => land.floorAt(x,z).d>m&&land.shore(x,z)>4.5&&!land.CAVES.some(c => { const q=c.at(x,z); return q.r<q.edge+1; }), drop=(n, m, f) => { for (let i=0,k=0;i<n&&k<n*40;k++) { const x=rr(x0+20,far), z=rr(z0+16,34); if (free(x,z,m)) { f(x,z); i++; } } };
    drop(70,2.4,(x,z) => t.rock(x,z,rr(.6,1.9))); drop(120,1.2,(x,z) => t.shrub(x,z,rr(.7,1.3))); drop(16,4,(x,z) => t.dead(x,z,rr(2.6,4.4))); drop(18,1,(x,z) => t.bones(x,z)); drop(22,3,(x,z) => t.pike(x,z,rr(0,360),rr(2.2,3.6),.7));
    for (let i=0;i<150;i++) { const x=rr(-2,far), z=rr(-24,28), f=land.floorAt(x,z); if (f.d<-.4&&f.d>-1.6) { const p=t.on(x,z); t.add('box',[x,p[1]+.05,z],[0,rr(0,90),0],[rr(.18,.4),rr(.18,.34),.16],t.pick(['rockA','rockB','bank']),{ castShadow:false }); } } },
  // Mesas far out on the plain.
  far:t => { for (const [x,z,r,h,m] of [[60,-260,38,46,'mesa2'],[210,-300,52,60,'mesa2'],[400,-190,40,54,'mesa'],[470,60,48,62,'mesa2'],[330,250,42,44,'mesa'],[120,280,50,50,'mesa2'],[-120,190,40,42,'mesa'],[-190,-60,46,56,'mesa2'],[-60,-220,30,36,'mesa']]) { t.add('cylinder',[x,t.land.LOW+h*.22,z],[0,x%50,0],[r*2.7,r*2.5,h*.44],m,{ sides:9, top:.82, castShadow:false }); t.add('cylinder',[x,t.land.LOW+h*.68,z],[0,x%70,0],[r*2,r*1.8,h*.62],m,{ sides:8, top:.84, castShadow:false }); } } };
