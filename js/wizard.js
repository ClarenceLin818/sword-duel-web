// The Wizard: an opponent for practice, a fighter's size, with a staff. He shoots fire from afar and swings the staff at whoever comes close, and he never blocks or parries. Asked for by Clarence: less health than the Knight, and one and a half times his damage.
// He fights by the Troll's rules (troll.js), with a bolt of fire in place of the spear. A clean hit while he is gathering the fire puts it out.
import { ARMS } from './sim.js';
import { BOSS, enlist } from './boss.js';
import { SCOUT } from './scout.js';
import { TrollSim } from './troll.js';
import { WIZARD_MOVES as M, WIZARD_CLIPS, THROWN, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks } from './wizard-moves.js';

// The Knight has the Scout's numbers. Two basic hits beat the Wizard, whatever the weapon, and one parry of his staff breaks his posture. A bolt that is parried costs him as much.
export const LIFE=[15,SCOUT.posture];
export const WIZARD={ ...BOSS, name:'Wizard', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried, basic:SCOUT.basic, dent:SCOUT.dent, // dent: the most posture a basic hit takes from him
  radius:.40, kneel:2.4, critical:1.9, struck:WIZARD_CLIPS.struck.total, ignite:WIZARD_CLIPS.ignite.total,
  turn:5.2, aim:5.6, walk:STRIDE.speed, accel:16, hot:0, haste:1, // hot 0: he never gets a second phase
  step:1.6, pause:[[.45,1.00],[.45,1.00]], nag:.08, first:.6,
  keep:[9.5,5.0], follow:30, // he comes up to within the first distance and steps back under the second; a second bolt follows the first however far away the player is
  quiet:true, flinch:.40,    // quiet: he walks like a fighter. flinch: a hit makes him give way this long
  leapWait:2.3, front:.42 }; // leapWait: seconds between two spells at least

// The flight of a bolt, see FLIGHT in troll.js. stays: how long it takes to burst. through: the share of its damage that still burns whoever blocks it, asked for by Clarence. A parry lets nothing through.
export const FIRE={ speed:15, size:.17, high:1.05, lead:.85, odds:.5, stays:.7, drop:.03, bend:.02, edge:.05, over:2.2, through:2/3 };
const STRINGS=[ { id:'swing', moves:['crook'], near:0, far:2.5, w:5 }, { id:'throw', moves:['bolt'], near:2.7, far:30, w:5, wait:'leapAt' }, { id:'twice', moves:['bolt','bolt'], near:5, far:12, w:2.5, wait:'leapAt' }, { id:'spring', moves:['retreat'], near:0, far:3.4, w:2.5, wait:'leapAt' } ];
export const STAFF=enlist({ id:'wizard', spec:WIZARD, M, clips:WIZARD_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'wizardstaff', strings:STRINGS, spin:'', leap:'throw', unparryable:[],
  fire:'bolt', // the move that is heard and seen as fire, see main.js
  sounds:{ bolt:[['firegather',THROWN.gather]] }, numbers:['spT','spX','spY','spZ','spA','spFall','spFar','spEnd','spHow','spLead'] });
ARMS.wizardstaff.sounds=SCOUT.sounds; // the staff is made of wood
// Where the crystal is when the fire leaves it: this far to his right, up and ahead.
const FROM=(b => b.at.map((v,i) => (v+b.y[i]*BODY.mallow)*SCALE))(bossBones(bossPose(M.bolt,THROWN.out)).staff);
const SHOT={ move:'bolt', back:'retreat', out:THROWN.out, flight:FIRE, from:FROM, reach:0, near:FROM[2] };

export class WizardSim extends TrollSim {
  get kit() { return STAFF; }
  get shot() { return SHOT; }
  resolve(i, move) {
    const how=super.resolve(i,move); if (i!==1||move!=='throw'||how!=='block'||this.opts.endless) return how;
    const p=this.s.f[0], damage=Math.round(this.blow(this.s.f[1],move).damage*(this.shot.flight.through||0)); if (!damage) return how; // in God mode it does none
    p.health=Math.max(0,p.health-damage); p.flash=0; this.emit('burn',0,{ move:this.shot.move, damage }); if (p.health<=0) { p.slide=0; this.set(p,'dead',{ block:false }); }
    return how; }
  shakes(f) { return f.move==='bolt'&&f.t<THROWN.out-1e-6; }
}
