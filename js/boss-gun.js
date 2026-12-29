// The healing pots and the shotgun in a boss fight. Everybody has the levels' pots at every try, asked for by Clarence. The shotgun is for whoever has accepted the Gods' offer (gift.js). Its rules are the ones of the levels, borrowed from island.js; here is only what a fight against one boss does differently.
import { ISLAND, IslandSim, SHOTGUN } from './island.js';
import { ARMS, WEAPON_IDS, RULES } from './sim.js';
import { GIFT, PLAIN, lays, picks } from './gift.js';

const wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), KEPT=IslandSim.prototype;
// Base: a boss's own rules, a class that extends BossSim. Players are always asked about through as, so the one in question is fighter 0.
export const armed=Base => {
  class Armed extends Base {
    get p() { return this.s.f[0]; }
    most(f) { return super.most?super.most(f):RULES.health; } // the witch has her own
    judge() { return this; }
    say(kind, data) { this.emit(kind,0,data); }
    begin(weapons) { super.begin(weapons); for (const id of WEAPON_IDS) ARMS[id].M.shotgun=SHOTGUN; }
    place(weapons) { super.place(weapons); for (const f of this.s.f) if (!f.giant) Object.assign(f,{ pots:ISLAND.pot.count, sip:-1, thirst:-9, asks:false, healed:false, gun:false, trig:-1, itch:-9, pulls:false, fired:false, ready:0, turned:0, point:0, used:false, held_:false, ...PLAIN }); }
    // What the buttons mean for the gift, the pots and the shotgun, before the fight sees them.
    hands(i, idle) {
      const s=this.s, p=this.p, map=i.map; if (map===GIFT.has&&!p.gun) { p.gun=true; p.boon=false; p.ready=s.now; }
      if (map===GIFT.gives&&p.state!=='dead'&&lays(p,(x,z) => this.open(x,z)>RULES.radius)) this.say('boon');
      p.held_=s.freeze>0; if (idle||p.state==='dead') { p.trig=p.sip=-1; return i; }
      if (map!==ISLAND.box.button) p.used=false; else if (picks(p,true,s.now)) this.say('found',{ what:'gun', boon:true });
      return this.trigger(this.drink(i)); }
    step(input) {
      const s=this.s, F=s.f, own=[...input], each=fn => this.seats.forEach((i,k) => { if (!F[i].gone) this.as(i,() => fn(k)); });
      each(k => { own[k]=this.hands(input[k],s.phase!=='fight'); }); super.step(own);
      if (s.phase==='fight') each(k => { if (!this.p.held_) this.shotgun(own[k]); }); }
    poised(f) { return !(f.trig>=0&&f.trig<ISLAND.gun.free-1e-6)&&super.poised(f); } // no attack comes out before the arm is free again
    points(i) { const [p,foe]=this.s.f; if (!i.loose) return this.toward(p,foe); const to=this.heads(p,foe,i); return this.aims(p,foe,to)?this.toward(p,foe):to; }
    // Whom a shot in this direction hits: him or nobody.
    coned(face=this.p.face) {
      const [p,m]=this.s.f, N=ISLAND.gun, d=this.span(), w=this.spec.radius; if (m.state==='dead'||d-w>N.far) return [];
      return Math.abs(wrap(this.toward(p,m)-face))<=N.arc+Math.asin(Math.min(1,w/Math.max(d,.01)))?[0]:[]; }
    pellets() { this.resolve(0,'shotgun'); }
    covers(yaw, locked) { const p=this.p; return !!p.gun&&this.loads(p)<=1e-6&&p.state!=='dead'&&this.s.phase==='fight'&&this.coned(this.points({ loose:!locked, yaw })).length>0; }
  }
  for (const k of ['drink','handy','loads','trigger','shotgun']) Object.defineProperty(Armed.prototype,k,{ value:KEPT[k], configurable:true, writable:true });
  return Armed; };
