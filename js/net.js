// Connects two browsers directly (WebRTC). PeerJS's free public service only introduces them to each other;
// after that the duel runs between the two browsers, or through PeerJS's relay when a network blocks direct links.
import { FLOORS } from './sim.js';
export const VERSION = 32;
const mapOf=m => FLOORS[m.map]?+m.map:0;
const LETTERS='abcdefghjkmnpqrstuvwxyz23456789', PREFIX='qbd-';
// An invite to fight the boss together starts with boss-, so that whoever opens it knows what they are joining.
export const newCode = boss => (boss?'boss-':'')+[...crypto.getRandomValues(new Uint8Array(8))].map(x => LETTERS[x%LETTERS.length]).join('');
export const forBoss = code => !!code?.startsWith('boss-');
export const codeIn = hash => (/^#((?:boss-)?[a-z2-9]{8})$/.exec(hash)||[])[1];
// For testing on one computer: ?broker=9000 uses a PeerServer on that port. Ignored anywhere but localhost.
const local = () => { const p=new URLSearchParams(location.search).get('broker'); return p&&['localhost','127.0.0.1'].includes(location.hostname) ? { host:'localhost', port:+p, path:'/', secure:false, config:{ iceServers:[] } } : {}; };
const WHY = { gone:'That invite isn’t open any more. Ask your friend for a new link.', full:'That fight already has two players.', version:'Your friend has a different version of the game. Both of you should reload the page.',
  service:'Can’t reach the free service that connects players. Check your internet, or try again in a few minutes.', blocked:'Your two networks wouldn’t connect. Try a phone hotspot, or another Wi-Fi.', old:'This browser can’t play online. Try the latest Chrome, Edge, Firefox or Safari.' };

export class Net {
  // on: { open(), start({ rtt, name, weapon, map, seed }), message(m), gone(), fail(text) }
  constructor(on) { this.on=on; this.peer=null; this.conn=null; this.live=false; }
  hello(h) { this.mine=h; } // () => ({ name, weapon, map, seed }). The host's seed decides what the boss does
  host(code) {
    this.me=0; this.code=code; const p=this.peer=new window.Peer(PREFIX+code,local());
    p.on('open',() => { this.opened=true; this.on.open(); }); p.on('connection',c => this.adopt(c)); this.watch(p);
  }
  join(code) {
    this.me=1; this.code=code; const p=this.peer=new window.Peer(local());
    p.on('open',() => { if (!this.conn) this.adopt(p.connect(PREFIX+code,{ reliable:false, serialization:'json' })); }); this.watch(p);
    this.timer=setTimeout(() => { if (!this.live) this.stop('blocked'); },20000);
  }
  watch(p) {
    p.on('error',e => { if (p!==this.peer) return; if (e.type==='peer-unavailable') this.stop('gone'); else if (e.type==='browser-incompatible') this.stop('old');
      else if (e.type==='webrtc') { if (!this.live&&this.me===1) this.stop('blocked'); } else if (!this.live&&!this.opened) this.stop('service'); });
    // The introduction service drops idle hosts now and then. Keep the invite open.
    p.on('disconnected',() => { if (p!==this.peer||p.destroyed||this.me!==0) return; clearTimeout(this.again); this.again=setTimeout(() => { if (p===this.peer&&!p.destroyed&&p.disconnected) p.reconnect(); },2000); });
  }
  adopt(c) {
    if (this.conn) { c.on('open',() => { c.send({ t:'no', why:'full' }); setTimeout(() => c.close(),500); }); return; }
    this.conn=c; let pings=[], them=null; const mine=() => c===this.conn;
    const go=setTimeout(() => { if (mine()&&!this.live&&this.me===0) this.drop(); },20000);
    c.on('open',() => { if (!mine()) return; const { name, weapon, map }=this.mine(); c.send({ t:'hi', v:VERSION, name, weapon, map }); });
    c.on('data',m => { if (!mine()||!m||typeof m!=='object') return;
      if (m.t==='hi') { if (m.v!==VERSION) { c.send({ t:'no', why:'version' }); return setTimeout(() => this.stop('version'),300); }
        them={ name:String(m.name||'').slice(0,16), weapon:m.weapon&3, map:mapOf(m) }; if (this.me===0) c.send({ t:'ping', c:performance.now() }); }
      else if (m.t==='no') this.stop(WHY[m.why]?m.why:'gone');
      else if (m.t==='ping') c.send({ t:'pong', c:m.c });
      else if (m.t==='pong'&&this.me===0&&!this.live) { pings.push(performance.now()-m.c); if (pings.length<8) return c.send({ t:'ping', c:performance.now() });
        if (!them) return; const rtt=pings.sort((a,b) => a-b)[4], h=this.mine(); c.send({ t:'go', rtt, weapon:h.weapon, map:h.map, seed:h.seed }); this.begin({ ...them, rtt, mine:h, map:h.map, seed:h.seed },go); }
      else if (m.t==='go'&&this.me===1&&them&&!this.live) this.begin({ ...them, weapon:m.weapon&3, rtt:Math.min(2000,Math.max(0,+m.rtt||0)), map:mapOf(m), seed:m.seed|0 },go);
      else if (m.t==='bye') this.drop(true);
      else if (this.live) this.on.message(m); });
    c.on('close',() => { if (mine()) this.drop(); }); c.on('error',() => { if (mine()&&!this.live&&this.me===1) this.stop('blocked'); });
  }
  begin(info,timer) { clearTimeout(timer); clearTimeout(this.timer); this.live=true; this.on.start(info); }
  send(m) { if (this.live&&this.conn?.open) try { this.conn.send(m); } catch {} }
  // The other player has gone. A host keeps the invite open, so the same link works again.
  drop() { const c=this.conn, was=this.live; this.conn=null; this.live=false; try { c?.close(); } catch {} if (was) this.on.gone(); if (this.me===1) this.end(); }
  stop(why) { this.end(); this.on.fail(WHY[why]); }
  end() { clearTimeout(this.timer); clearTimeout(this.again); try { if (this.live&&this.conn?.open) this.conn.send({ t:'bye' }); } catch {} const p=this.peer; this.peer=this.conn=null; this.live=this.opened=false; if (p) setTimeout(() => p.destroy(),200); }
}
