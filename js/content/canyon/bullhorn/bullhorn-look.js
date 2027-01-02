// How Bullhorn looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as bull from './bullhorn-moves.js';
import * as BULL from './bullhorn-model.js';
import { Cracks } from '../../../drawing/ground-cracks.js';
import { appears } from '../../../definitions/registry.js';

// The ground breaks where the end of Bullhorn's log lands, like under the orc but smaller.
class Split extends Cracks {
  constructor(...a) { super(...a); this.root.scale.setScalar(.5); }
  happened(e) { if (e.kind==='slam'&&e.move==='timber') this.due=true; }
  draw(f, at, t, dt) { const d=bull.BULLHORN_MOVES.timber.hits[0].splash.ahead; super.draw(f,{ x:at.x+Math.sin(f.face)*d, z:at.z+Math.cos(f.face)*d },t,dt); } }

appears('treelog',{ moves:bull, parts:BULL.PARTS, paint:BULL.PAINT, fury:BULL.FURY, trail:['#fff1d6','#fff1d6'], eyes:.215, pupils:.210, mouth:-.010,
  hands:['log'], chest:2.0, flows:true, calmBrows:true,
  frame:{ long:1.5, from:1.6, near:.75, tilt:-5 },
  extras:() => [Split] });
