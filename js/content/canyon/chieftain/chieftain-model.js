// The Troll Chieftain's body and his war spear, as flat triangles, one group per bone. Head, arms and legs are the Troll's (troll-model.js); what shows his rank is his own.
// Our own design: a broad old Troll with a fan of red feathers, half a mask of bone, a cloak of hide with a red hem, a skull on his left shoulder, bronze rings on longer tusks and a belt of trophies.
import { BODY } from './chieftain-moves.js';
import { PAINT as TROLL, modelOf } from '../troll/troll-model.js';
export const PAINT={ ...TROLL, skin:'#37998C', skin2:'#27716E', hide:'#7A4E30', hide2:'#4F3122', cloak:'#6B4630', cloak2:'#553624', hem:'#B3261E', bone:'#EFE4C4', bone2:'#CDBB92', iron:'#5B5F66', iron2:'#3C4047', bronze:'#D9A441', sash:'#B3261E', sash2:'#841A16', plume:'#D8332A', plume2:'#A4201D', socket:'#231F2B', steel:'#C6D0D8', steel2:'#8C9AA6' };
export const FURY={};
const skull=({ part, box, disc, tube }, [x,y,z], k) => { box(x,y,z,.058*k,.050*k,.055*k,'bone',.4); box(x,y-.050*k,z+.022*k,.036*k,.024*k,.034*k,'bone2',.3); for (const s of [-1,1]) { disc(x+s*.024*k,y+.002*k,z+.054*k,.016*k,.017*k,.006,'socket',6); tube([[x+s*.026*k,y-.060*k,z+.040*k,.010*k],[x+s*.040*k,y-.050*k,z+.066*k,.009*k],[x+s*.042*k,y-.018*k,z+.076*k,.002]],'tusk',5); } };
const own={
  // A long shaft bound with red cloth, and a broad iron blade like a leaf with two hooks at its foot. thin: only what shows in the bundle on his back.
  spear:({ S, loft, tube }) => (at, thin) => { const T1=S.tip, Q=(pts, ...o) => tube(pts.map(([x,y,z,r]) => [...at([x,y,z]),r]),...o);
    if (!thin) { Q([[0,-S.butt,0,.010],[0,-S.butt+.05,0,.026],[0,-S.butt+.10,0,.022]],'iron2',6); Q([[0,-S.butt+.08,0,.021],[-.005,-.25,.003,.021],[0,0,0,.022],[.005,.40,-.003,.021],[0,T1-.46,0,.023]],i => i%2?'wood':'wood2',6); Q([[-.004,-.11,.002,.027],[0,0,0,.029],[.003,.11,-.001,.027]],'sash2',6); Q([[0,.52,0,.026],[0,.60,0,.028],[0,.68,0,.026]],'wrap2',6); }
    else Q([[0,T1-.95,0,.020],[0,T1-.44,0,.022]],'wood',5);
    const w=thin?.72:1; loft([[T1-.44,.030,.022],[T1-.36,.058*w,.026],[T1-.27,.108*w,.024],[T1-.16,.092*w,.020],[T1-.06,.044*w,.013],[T1,.002,.002]].map(([y,a,b]) => [[a,y,0],[a*.3,y,b],[-a*.3,y,b],[-a,y,0],[-a*.3,y,-b],[a*.3,y,-b]].map(at)),(i,k) => k===1||k===4?'steel2':'steel');
    for (const k of [-1,1]) loft([[.026,T1-.42,.018],[.090*w,T1-.40,.013],[.125*w,T1-.47,.003]].map(([x,y,d]) => [[k*x,y-.022,-d],[k*x,y+.022,-d],[k*x,y+.022,d],[k*x,y-.022,d]].map(at)),'iron');
    Q([[0,T1-.50,0,.029],[0,T1-.45,0,.034],[0,T1-.40,0,.030]],'bronze',6);
    if (!thin) for (const [a,l] of [[.3,.24],[2.4,.20],[4.4,.27]]) { const c=Math.cos(a), s=Math.sin(a); Q([[c*.024,T1-.50,s*.024,.010],[c*.052,T1-.50-l*.5,s*.052,.020],[c*.050,T1-.50-l,s*.050,.006]],i => i?'plume2':'plume',5); } },
  pelvis(K) { const { part, blob, box, loft, tube }=K; part('pelvis');
    blob([[.120,.100,-.10],[.155,.122,-.04],[.152,.118,.05],[.128,.102,.13]],'hide2'); blob([[.162,.130,.010],[.172,.138,.026],[.170,.136,.074],[.158,.126,.088]],'sash'); box(0,.050,.138,.050,.042,.016,'bronze');
    for (const [z,k] of [[.126,1],[-.126,-1]]) loft([[.03,.094,0],[-.16,.110,.024],[-.34,.088,.036],[-.40,.040,.040]].map(([y,w,d]) => [[-w,y,z+k*d-.009],[w,y,z+k*d-.009],[w,y,z+k*d+.009],[-w,y,z+k*d+.009]]),i => i===1?'hem':'sash2');
    for (const k of [-1,1]) { loft([[.03,.066],[-.12,.076],[-.21,.014]].map(([y,w],i) => [[k*.152,y,-w],[k*(.170+i*.014),y,-w],[k*(.170+i*.014),y,w],[k*.152,y,w]]),'fur'); skull(K,[k*.112,-.030,.140],.72); }
    tube([[-.112,.02,.142,.008],[-.05,-.02,.156,.008],[.05,-.02,.156,.008],[.112,.02,.142,.008]],'bronze',5); },
  trunk(K) { const { S, part, blob, loft, ring, tube, box, spear }=K; part('chest');
    blob([[.118,.092,-.05],[.136,.102,.04],[.148,.108,.10],[.205,.138,.21],[.258,.160,.33],[.262,.152,.41],[.190,.122,.480],[.088,.082,.510]],'skin',0,10); blob([[.086,.036,.06,.078],[.096,.038,.14,.090],[.084,.032,.19,.106]],'pale');
    for (const k of [-1,1]) { loft([[.22,.052,.124],[.27,.102,.142],[.345,.108,.148],[.395,.064,.128]].map(([y,w,z]) => ring(w,.028,y,k*.112,z,8)),'pale'); for (const [y,a] of [[.140,.090],[.182,.118]]) tube([[k*.060,y+.014,.134+(y-.15)*.4,.008],[k*a*1.12,y,.120+(y-.15)*.4,.012],[k*(a*1.12+.040),y+.026,.080+(y-.15)*.4,.007]],'bone',5); }
    tube([[-.200,.465,.060,.012],[-.140,.395,.150,.014],[0,.335,.196,.015],[.140,.395,.150,.014],[.200,.465,.060,.012]],'hide2',5); for (const [x,y,z,l] of [[0,.322,.206,.095],[.052,.340,.200,.075],[-.052,.340,.200,.075],[.102,.368,.180,.062],[-.102,.368,.180,.062],[.148,.402,.146,.050],[-.148,.402,.146,.050]]) tube([[x,y+.008,z,.016],[x*1.05,y-l*.5,z+.012,.012],[x*1.02,y-l,z+.008,.002]],'tusk',5); // teeth of what he hunted
    // the cloak: from both shoulders down his back, wider below, its torn hem red. It lies close, so that it never goes through his legs.
    loft([[.470,.235,-.105,.020],[.400,.300,-.165,.020],[.220,.285,-.200,.018],[.020,.285,-.225,.016],[-.170,.340,-.262,.014]].map(([y,w,z,d]) => [[-w,y,z+.060],[-w*.5,y,z],[w*.5,y,z],[w,y,z+.060],[w,y,z+.060-d*2],[w*.5,y,z-d*2],[-w*.5,y,z-d*2],[-w,y,z+.060-d*2]]),i => i%2?'cloak2':'cloak');
    for (let i=0;i<5;i++) { const x=(i-2)*.134, z=-.280+Math.abs(i-2)*.024; loft([[-.150,.064],[-.250,.056],[i%2?-.345:-.300,.010]].map(([y,w]) => [[x-w,y,z-.014],[x+w,y,z-.014],[x+w,y,z+.014],[x-w,y,z+.014]]),'hem'); }
    blob([[.215,.090,.440,-.070],[.245,.125,.470,-.060],[.200,.115,.515,-.055],[.105,.080,.540,-.050]],'fur'); // the fur along its collar
    // a skull on his left shoulder, over an iron plate
    loft([[.350,.030],[.395,.112],[.460,.120],[.510,.050]].map(([y,w]) => ring(w,w*.95,y,-.300,0,8)),'iron'); loft([[.385,.116],[.400,.124],[.418,.118]].map(([y,w]) => ring(w,w*.95,y,-.300,0,8)),'bronze'); skull(K,[-.320,.545,.040],1.45);
    loft([[.385,.060],[.420,.106],[.462,.096],[.490,.040]].map(([y,w]) => ring(w,w*.95,y,.292,0,8)),'fur');
    // the bundle on his back, over the cloak
    const [qx,qy,qz]=S.quiver, a=26*Math.PI/180, b=-10*Math.PI/180, put=(dx,dz) => ([x,y,z]) => { const X=x+dx, Z=z+dz-.115, v=y-.62, y1=v*Math.cos(b)-Z*Math.sin(b), z1=Z*Math.cos(b)+v*Math.sin(b); return [qx+X*Math.cos(a)+y1*Math.sin(a),qy+y1*Math.cos(a)-X*Math.sin(a),qz+z1]; }, Q=put(0,0), hoop=rows => rows.map(([y,r]) => Array.from({ length:8 },(_,k) => { const g=(k+.5)/8*2*Math.PI; return Q([Math.cos(g)*r,y,Math.sin(g)*r]); }));
    loft(hoop([[.36,.056],[.40,.078],[.70,.088],[.88,.092]]),i => i===0?'hide2':'hide'); for (const y of [.46,.84]) loft(hoop([[y-.024,.095],[y+.024,.097]]),'bronze'); for (const [dx,dz,down] of [[-.040,.024,0],[.042,.020,-.07],[0,-.042,-.03]]) { const p=put(dx,dz); spear(([x,y,z]) => p([x,y+down,z]),true); }
    tube([[.215,.450,-.090,.016],[.222,.485,.030,.017],[.140,.420,.150,.017],[-.010,.290,.172,.017],[-.140,.165,.128,.017],[-.185,.100,.000,.016]],'hide2',5,1.7); },
  // Five long red feathers in a fan from ear to ear, their tips of bone, over a short comb of hair. A bone of its own, because it swings behind.
  crest({ part, loft, ring, tube, box }) { part('crest'); for (const [z,y,h,c] of [[.075,-.020,.13,'hair3'],[.020,.010,.17,'hair'],[-.050,.010,.18,'hair2'],[-.110,-.045,.16,'hair']]) loft([[0,.036,.044],[.5,.034,.040],[1,.004,.004]].map(([u,a,d]) => ring(a,d,y-.04+u*h,0,z-.03*u,6,.5,.3)),c);
    box(0,-.010,-.020,.105,.024,.050,'bronze',.3); for (let i=0;i<5;i++) { const a=(i-2)*27*Math.PI/180, l=.52-Math.abs(i-2)*.055, s=Math.sin(a), c=Math.cos(a), z=u => -.030-.11*u*u, row=(u, w) => { const x=s*l*u, y=.010+c*l*u, X=c*w, Y=-s*w; return [[x-X,y-Y,z(u)-.010],[x+X,y+Y,z(u)-.010],[x+X,y+Y,z(u)+.010],[x-X,y-Y,z(u)+.010]]; };
      loft([row(0,.014),row(.25,.040),row(.55,.058),row(.80,.050)],k => k===1?'plume':'plume2'); loft([row(.80,.050),row(.92,.032),row(1.0,.003)],'bone'); } },
  // On his face: half a mask of bone over the left side, paint on the other, rings on tusks that reach higher. On his arms and legs: iron and a red band.
  more({ S, part, loft, ring, tube, box, disc }) { part('head');
    // the mask: a plate over the brow, one on the cheek, and a strip beside the eye that joins them
    const plate=rows => loft(rows.map(([y,from,to,z,back]) => [[-to,y,z-back],[-(from+to)/2,y,z-back*.25],[-from,y,z],[-from,y,z-.05],[-to,y,z-back-.05]]),(i,k) => k===0?'bone2':'bone');
    plate([[.244,.016,.150,.216,.075],[.285,.012,.158,.222,.090],[.335,.018,.138,.190,.090],[.362,.040,.095,.140,.040]]); plate([[.070,.070,.112,.196,.040],[.112,.050,.150,.206,.070],[.172,.052,.160,.206,.080]]); plate([[.165,.124,.162,.176,.045],[.250,.122,.164,.180,.045]]);
    for (const y of [.300,.276]) box(-.070,y+.012,.206-(y-.276)*.6,.026,.005,.012,'socket',.2);
    tube([[.045,.318,.128,.009],[.085,.296,.128,.011],[.118,.258,.116,.008]],'bone',5); tube([[.085,.176,.160,.008],[.108,.140,.146,.011],[.104,.090,.130,.006]],'bone',5); 
    for (const k of [-1,1]) { tube([[k*.164,.100,.312,.0175],[k*.172,.165,.318,.013],[k*.160,.235,.306,.003]],'tusk',6); tube([[k*.150,.052,.294,.023],[k*.158,.074,.304,.022]],'bronze',6); tube([[k*.164,.112,.313,.020],[k*.166,.128,.314,.019]],'bronze',6); }
    for (const [s,k] of [['r',1],['l',-1]]) { part('fore_'+s); loft([[.150,.070],[.170,.080],[.290,.070],[.310,.060]].map(([y,w]) => ring(w,w*.96,y,0,0,8)),'iron'); for (const y of [.180,.285]) loft([[y-.010,.080-(y-.18)*.08],[y+.010,.081-(y-.18)*.08]].map(([y,w]) => ring(w,w*.96,y,0,0,8)),'bronze'); if (k>0) loft([[.075,.064],[.095,.074],[.130,.068]].map(([y,w]) => ring(w,w,y,0,0,8)),'sash');
      part('shin_'+s); loft([[.030,.074],[.060,.086],[.200,.072],[.225,.060]].map(([y,w]) => ring(w,w,y,0,-.004,8)),'iron2'); box(0,.120,.076,.020,.075,.012,'bone',.4); } } };
export const PARTS=modelOf(BODY,own);
