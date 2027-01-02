// The Mountain Witch's body in both her shapes, as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Made with the same pieces as the Wizard.
// young, old: what only one of her two shapes has; witch-view.js shows the right ones. Her kimono below the sash and the young one's long hair are in witch-view.js, because they bend.
import { BODY as S } from './witch-moves.js';
import { build } from '../../../engines/large-body-kit.js';
export const PAINT={ skin:'#F1DCCD', shade:'#D8B7A6', cheek:'#E3A59C', nose:'#E6C9B8', white:'#FBF8EE', ink:'#241C2A', lips:'#B3263A', kohl:'#8E2438', hair:'#1C1824', hair2:'#2C2536', robe:'#43305F', robe2:'#38274F', deep:'#43305F', deep2:'#38274F', cream:'#E9DFEE', gold:'#8C1F33', collar:'#F0E7DF', sash:'#A62A3E', sash2:'#7F1C2E', cord:'#E0B04A', comb:'#E0B04A', bead:'#C9364B',
  steel:'#D9DDE6', steel2:'#9AA2B2', grip:'#5A2230', bone:'#E8E0C8', mane:'#F4F2EC', mane2:'#D9D6D2', mane3:'#BDB9BA', line:'#8E9477', wart:'#6F7A58', gum:'#5B1A28', nail:'#3B3240', nail2:'#6FBF3A', eye:'#FBF8EE', patch:'#6A5A4A' };
// Her colours change with her: grey-green skin, yellow eyes, a faded kimono.
export const FURY={ skin:'#B4BC9A', shade:'#8C9576', cheek:'#99A17F', nose:'#A3AB88', eye:'#F6D34A', lips:'#4C2A33', robe:'#575066', robe2:'#4A4458', collar:'#B8AE9E', sash:'#6E3038', sash2:'#54252C' };
export const RAGS={ deep:'#575066', deep2:'#4A4458', cream:'#8A8294', gold:'#3C3648' }; // the old one's skirt

export const PARTS=build(({ part, loft, ring, blob, box, disc, cone, tube, facing }) => {
  // ---------- body ----------
  part('pelvis'); blob([[.105,.118,-.03],[.122,.128,.04],[.120,.120,.10],[.112,.108,.13]],(i,k) => k%2?'robe':'robe2',0,12);
  part('chest'); blob([[.112,.102,-.06],[.122,.110,.02],[.142,.122,.14],[.158,.122,.24],[.150,.104,.31],[.075,.070,.365]],(i,k) => k%2?'robe':'robe2',0,12);
  blob([[.126,.116,-.045],[.136,.124,-.030],[.138,.126,.090],[.128,.118,.105]],(i,k) => k%3?'sash':'sash2',0,12); blob([[.137,.126,.018],[.143,.131,.024],[.143,.131,.042],[.137,.126,.048]],'cord',0,12); disc(0,.033,.131,.024,.024,.014,'cord',8); // a wide sash with a cord round it
  for (const k of [-1,1]) loft([[.085,.030,.128,-.012],[.20,.030,.128,.040],[.30,.026,.098,.072],[.365,.020,.030,.078],[.385,.016,-.050,.050]].map(([y,w,z,x]) => [[k*(x-w),y-w*.35,z-.010],[k*(x+w),y+w*.35,z-.014],[k*(x+w),y+w*.35,z+.008],[k*(x-w),y-w*.35,z+.014]]),'collar'); // the white collar, crossed over
  part('chest','young'); box(0,.040,-.150,.085,.062,.040,'sash',.3); box(0,.040,-.190,.030,.070,.012,'sash2',.3); for (const k of [-1,1]) loft([[-.23,.044],[-.08,.040],[.02,.020]].map(([y,w]) => ring(w,.010,y,k*(.045-(y+.02)*.12),-.170,6,.5,0)),'sash2'); // a bow at her back
  part('chest','old'); for (let i=0;i<4;i++) box(0,.09+i*.075,-.128-.018*Math.sin(i*1.1),.020,.024,.018,'shade',.4); box(.080,.205,.118,.034,.036,.008,'patch',.2); box(-.070,.03,.124,.026,.034,.010,'patch',.2); // her spine shows through
  for (const [x,l,d] of [[-.10,.10,.10],[.02,.13,.12],[.09,.08,.11]]) loft([[-.05-l,.003],[-.05,.030]].map(([y,w]) => ring(w,.007,y,x,d,4)),'sash2'); // torn ends of the sash
  // ---------- head ----------
  part('head'); loft([[-.08,.044,.042,-.01],[.02,.046,.044,.0],[.06,.050,.050,.005]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),'skin');
  { const n=9; loft(Array.from({ length:n+1 },(_,i) => { const u=i/n, a=(u-.5)*Math.PI*.985, y=.185+.172*Math.sin(a), jaw=y<.16?1-.22*((.16-y)/.15)**1.4:1; return ring(.158*Math.cos(a)*jaw,.160*Math.cos(a)*(jaw*.5+.5),y,0,.010+(1-jaw)*.05,16,.5,0); }),'skin'); }
  part('head','young'); for (const k of [-1,1]) { disc(k*.092,.140,.122,.026,.015,.022,'cheek',8); tube([[k*.026,.206,.170,.004],[k*.044,.224,.170,.007],[k*.074,.226,.162,.007],[k*.096,.212,.148,.007],[k*.118,.226,.126,.002]],'ink',4); tube([[k*.026,.262,.160,.003],[k*.062,.278,.152,.006],[k*.098,.270,.134,.002]],'hair',4); } tube([[0,.180,.162,.006],[0,.158,.174,.010],[0,.150,.170,.006]],'nose',5);
  // her hair: smooth over the head, a straight fringe, and two locks down her cheeks. The long part is in witch-view.js
  loft([[.150,.176,.120,-.070],[.215,.186,.165,-.030],[.262,.187,.186,-.004],[.315,.168,.176,-.006],[.358,.115,.128,-.012],[.384,.030,.036,-.014]].map(([y,w,d,z]) => ring(w,d,y,0,z,16,.5,0)),(i,k) => k%4===1?'hair2':'hair');
  loft([.128,.186].map(z => [-1,1].flatMap(k => k<0?[[-.142,.262,z-.060],[-.142,.345,z-.080]]:[[.142,.345,z-.080],[.142,.262,z-.060]])),'hair'); for (let i=0;i<7;i++) { const x=(i-3)*.041, z=.176-Math.abs(i-3)**2*.0062; loft([[.246+.006*(i%2),.020],[.330,.022],[.350,.014]].map(([y,w],j) => ring(w,.014,y,x,z-j*.022,4,.5,1)),i%2?'hair':'hair2'); }
  for (const k of [-1,1]) loft([[-.050,.006,.050],[-.030,.026,.056],[.120,.028,.080],[.270,.030,.090]].map(([y,w,z]) => ring(w,.016,y,k*(.152+.012*(y>.1)),z,6)),(i) => i%2?'hair':'hair2');
  tube([[-.100,.322,-.120,.010],[0,.366,-.132,.013],[.100,.322,-.120,.010]],'comb',5); for (const [x,y] of [[.128,.300],[.150,.262],[.146,.222]]) disc(x+.034,y,.052,.014,.014,.012,x>.14&&y<.24?'comb':'bead',6); tube([[.060,.372,-.110,.006],[.170,.420,-.080,.007],[.235,.448,-.062,.004]],'comb',5); for (let i=0;i<5;i++) { const a=i/5*2*Math.PI; disc(.172+Math.cos(a)*.030,.292+Math.sin(a)*.030,.082,.020,.020,.012,'bead',6); } disc(.172,.292,.092,.012,.012,.010,'comb',6); // a comb, a pin and a red flower
  part('head','old'); // sunken cheeks, a hooked nose, a long chin, wrinkles and a wart
  tube([[0,.240,.150,.018],[0,.205,.196,.026],[0,.165,.236,.024],[0,.130,.238,.014],[0,.118,.226,.005]],'nose',6); disc(.021,.182,.224,.012,.012,.010,'wart',6); loft([[-.045,.012,.140],[-.022,.034,.140],[.012,.048,.110],[.030,.040,.090]].map(([y,w,z]) => ring(w,w*.8,y,0,z,8)),'skin');
  for (const k of [-1,1]) { tube([[k*.038,.146,.170,.004],[k*.070,.112,.150,.006],[k*.078,.066,.128,.003]],'line',4); tube([[k*.034,.170,.160,.003],[k*.070,.158,.150,.006],[k*.104,.176,.124,.003]],'line',4); disc(k*.112,.122,.090,.026,.034,.018,'shade',8); tube([[k*.060,.300,.150,.003],[k*.030,.306,.160,.005],[0,.302,.164,.004]],'line',4); loft([[.140,.008,.014],[.175,.018,.034],[.235,.016,.040],[.300,.003,.060]].map(([y,w,d],i) => ring(w,d,y,k*(.158+i*.018),-.004-i*.012,6)),'skin'); }
  tube([[-.090,.322,.128,.004],[0,.330,.150,.006],[.090,.322,.128,.004]],'line',4);
  part('head','eyes'); for (const k of [-1,1]) disc(k*.058,.204,.140,.032,.025,.028,'eye',12);
  part('head','pupils'); for (const k of [-1,1]) disc(k*.056,.203,.167,.016,.021,.006,'ink',8);
  part('head','brows'); for (const k of [-1,1]) loft([.150,.176].map(z => [[k*.016,.236,z],[k*.016,.248,z],[k*.100,.272,z-.030],[k*.104,.262,z-.030]]),'ink');
  part('head','mouth'); disc(0,.090,.140,.026,.012,.022,'lips',10); disc(0,.090,.150,.020,.0055,.014,'ink',8); for (const k of [-1,1]) cone(k*.012,.094,.163,.0045,-.011,'bone',4);
  part('head','grit'); disc(0,.090,.140,.034,.015,.022,'lips',10); disc(0,.090,.150,.028,.009,.014,'ink',8); for (let i=0;i<5;i++) cone((i-2)*.011,.098,.164,.005,-.014,'bone',4);
  // the old one's hair: white, and it stands off her head in every direction. It has a bone of its own that follows a little late
  part('mane','old'); { const C=[0,.235,-.075], ways=(n,i) => { const y=1-2*(i+.5)/n, a=i*2.39996, r=Math.sqrt(1-y*y); return [r*Math.cos(a),y,r*Math.sin(a)]; }, face=d => d[2]>.34&&d[1]<.66;
    // a cloud of lumps, and all over it thin kinked wisps
    for (let i=0;i<30;i++) { const d=ways(30,i), r=.120+.035*Math.abs(Math.sin(i*4.7)); if (d[2]>.45&&d[1]<.80) continue; const c=C.map((v,j) => v+d[j]*[.255,.245,.215][j]); loft([-.9,-.45,.1,.6,.92].map((u,q) => ring(r*Math.sqrt(1-u*u)*(1+.10*Math.sin(i+q*2.1)),r*Math.sqrt(1-u*u),c[1]+r*u*1.05,c[0],c[2],7,.5+i,0)),(j,k) => (i+j+k)%5===0?'mane3':(i+k)%2?'mane':'mane2'); }
    for (let i=0;i<130;i++) { const d=ways(130,i); if (face(d)) continue; const long=.22+.12*Math.abs(Math.sin(i*5.3))+(d[1]<-.2?.09:0), side=[-d[2],.3*Math.sin(i),d[0]], up=[-d[0]*d[1],1-d[1]*d[1],-d[2]*d[1]], p=(u,j) => C.map((v,q) => v+d[q]*(.225+long*u)+side[q]*.036*(j%2?1:-1)*(j>0)*Math.cos(i*1.7)+up[q]*.036*(j%2?1:-1)*(j>0)*Math.sin(i*1.7)-(q===1?.05*u*u:0));
      tube([[...p(.0,0),.050],[...p(.28,1),.046],[...p(.54,2),.036],[...p(.78,3),.023],[...p(1,4),.004]],i%6===0?'mane3':i%2?'mane':'mane2',4); } }
  // ---------- limbs ----------
  for (const [s,k] of [['r',1],['l',-1]]) {
    part('arm_'+s); loft([[-.045,.045],[.005,.070],[.080,.068],[.200,.060],[S.upper+.025,.060]].map(([y,w]) => ring(w,w,y,0,0,8)),(i,q) => q%2?'robe':'robe2');
    part('fore_'+s); loft([[.14,.030],[.24,.027],[S.fore-.02,.025]].map(([y,w]) => ring(w,w,y,0,0,6)),'skin');
    part('fore_'+s,'young'); { const w=[[-.035,.054,.054,0],[.06,.062,.080,-.02],[.15,.062,.130,-.065],[.235,.062,.185,-.115],[.245,.058,.180,-.115]]; loft(w.map(([y,x,d,z]) => ring(x,d,y,0,z,10,.5,1)),(i,q) => i===3?'cream':q%2?'robe':'robe2'); loft([[.238,.050,.168,-.113],[.250,.046,.160,-.113]].map(([y,x,d,z]) => ring(x,d,y,0,z,10,.5,1)),'gold'); } // long hanging sleeves
    part('fore_'+s,'old'); loft([[-.035,.054],[.06,.058],[.12,.064]].map(([y,w]) => ring(w,w*1.1,y,0,0,8)),(i,q) => q%2?'robe':'robe2'); for (let i=0;i<6;i++) { const a=i/6*2*Math.PI; loft([[.115,.030],[.17+.05*Math.abs(Math.sin(i*2.7+k)),.003]].map(([y,w]) => ring(w*Math.abs(Math.sin(a))+.006,w*Math.abs(Math.cos(a))+.006,y,.056*Math.cos(a),.062*Math.sin(a),4)),'robe2'); }
    part('hand_'+s,'arms'); box(0,.014,0,.013,.038,.034,'skin',.35); tube([[0,.002,.026,.012],[-k*.006,.030,.046,.010],[-k*.010,.052,.050,.008]],'skin',5);
    part('hand_'+s,'young'); for (let i=0;i<4;i++) { const z=(1.5-i)*.017, l=[.066,.078,.074,.058][i]; tube([[0,.040,z,.0095],[-k*.004,.040+l*.5,z*1.1,.0085],[-k*.012,.040+l,z*1.1,.005]],'skin',5); }
    part('hand_'+s,'old'); for (let i=0;i<4;i++) { const z=(1.5-i)*.022, l=[.080,.096,.092,.072][i]; tube([[0,.036,z,.012],[k*.014,.036+l*.45,z*1.25,.013],[k*.004,.036+l*.75,z*1.4,.0115],[-k*.006,.036+l,z*1.45,.010]],'skin',5); }
    part('hand_'+s,'nails'); for (let i=0;i<4;i++) { const z=(1.5-i)*.022, l=[.080,.096,.092,.072][i], n=[.20,.26,.25,.18][i]; tube([[-k*.004,.030+l,z*1.45,.012],[-k*.012,.036+l+n*.4,z*1.6,.011],[-k*.034,.036+l+n*.75,z*1.72,.008],[-k*.072,.036+l+n,z*1.78,.0015]],(j) => j<2?'nail':'nail2',5); } tube([[-k*.010,.050,.050,.010],[-k*.022,.105,.072,.008],[-k*.046,.150,.082,.0015]],'nail',5);
    part('thigh_'+s); loft([[0,.066],[.20,.058],[S.thigh+.01,.042]].map(([y,w]) => ring(w,w,y,0,0,6)),'skin');
    part('shin_'+s); loft([[-.02,.042],[.10,.046],[.26,.034],[S.shin,.028]].map(([y,w]) => ring(w,w,y,0,-.004,6)),'skin');
    part('foot_'+s,'young'); loft([[-.045,.036,.088,.034],[-.010,.036,.080,.030],[.030,.030,.036,0],[.060,.030,.032,0]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),'collar'); box(0,-.058,.034,.042,.012,.098,'patch',.2); for (const q of [-1,1]) tube([[0,-.012,.090,.006],[q*.034,-.030,.030,.006]],'gold',4);
    part('foot_'+s,'old'); loft([[-.068,.034,.075,.026],[-.030,.036,.070,.022],[.020,.028,.034,0],[.050,.027,.030,0]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),'skin'); for (let i=0;i<4;i++) { const x=(i-1.5)*.021; tube([[x,-.050,.088,.013],[x*1.35,-.046,.122,.012],[x*1.45,-.060,.140,.009]],'skin',5); cone(x*1.5,-.062,.146,.007,.028,'nail',4); }
  }
  part('hand_r','knife'); tube([[0,.028,-.060,.009],[0,.030,.040,.010]],'grip',5); // a small knife: held across the palm, its point the way her arm goes
  loft([[.03,.014,.007],[.10,.018,.007],[.24,.013,.005],[.36,.001,.001]].map(([y,w,d]) => ring(d,w,y,0,.044+(y-.03)*.03,4,.5,0)),(i,k) => k%2?'steel':'steel2'); box(0,.026,.044,.010,.010,.026,'cord',.2);
});
for (const p of PARTS) if (p.bone==='mane') p.line=.005; // so many thin pieces need a thin outline
