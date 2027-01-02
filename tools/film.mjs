// Films attacks from the side and as the player sees it, at full speed and then at half speed round the hit, and puts them on one page: before beside after. Every change that looks different goes to Clarence this way.
//   git worktree add ../before origin/main
//   (the other copy must be version 146 or newer: the fields of a fight had other names before)
//   node tools/film.mjs /tmp/film --before ../before toast,smash,2.6 orcaxe,slash1,1.6 quillblade,dashAttack,2
// --close: only him, near and from ahead, through the whole move, to judge how he holds his weapon: before and after beside each other in one clip.
// --also neck.near=.5: with --close one more picture, of this copy with another number in js/definitions/handling.js, so that Clarence can choose between them.
// --stills: no clips but four pictures of each attack with the same camera, before above after: as he stands, drawn back, at the hit and at the end of the blow. A tenth of the time, for looking while you draw.
// An attack out of a dash or a roll is filmed with the dash or the roll before it, at real buttons, and every close clip runs on until he stands ready again.
// An attack is who,move,distance[,hot]. who: a player's weapon, a mob or a boss, by its id. distance: in metres between the two. hot: 1 for a boss in the second phase. Without --before only the copy this tool is in is filmed.
// Needs Playwright with Chromium and ffmpeg, as a cloud session has them; PLAYWRIGHT=<path> names another Playwright. Writes <out>/index.html with its clips beside it.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { scriptsIn } from './scripts.mjs';

const args=process.argv.slice(2), close=args.includes('--close')&&!!args.splice(args.indexOf('--close'),1), stills=args.includes('--stills')&&!!args.splice(args.indexOf('--stills'),1), a2=args.indexOf('--also'), also=a2<0?'':args.splice(a2,2)[1], at=args.indexOf('--before'), before=at<0?null:path.resolve(args.splice(at,2)[1]), [out,...wanted]=args, here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if (!out||!wanted.length) { console.log('usage: node tools/film.mjs <out folder> [--before <other copy>] who,move,distance[,hot] ...'); process.exit(1); }
const need=createRequire(import.meta.url), found=[process.env.PLAYWRIGHT,'playwright','/opt/node-tools/node_modules/playwright','/opt/node22/lib/node_modules/playwright'].filter(Boolean).find(p => { try { need.resolve(p); return true; } catch { return false; } });
if (!found) { console.log('No Playwright found. Set PLAYWRIGHT to where it is.'); process.exit(1); }
const { chromium }=need(found);

// The page that does the filming. It is built here and served from the copy that is filmed, so that both copies are filmed the same way.
const PAGE=`<!doctype html><html data-version="1"><canvas id=c width=640 height=520></canvas><script type="importmap">{"imports":{"three":"./vendor/three.min.js"}}</script><script type=module>
import * as T from 'three'; import { FightView } from './js/drawing/view.js'; import * as S from './js/rules/sim.js'; import { BOSSES } from './js/engines/bosses.js'; import { MOBS } from './js/engines/mobs.js'; import { fetchAllScripts } from './js/definitions/catalog.js'; import * as H from './js/definitions/handling.js';
const get=u => fetch(u).then(r => r.json()); await fetchAllScripts(true); S.loadWeapons(); const figures=await import('./js/drawing/figure-files.js').then(F => F.loadFigures(get),async () => ({ fighters:await get('data/fighters.json'), weapons:await get('data/weapons.json') })), faces=await new T.TextureLoader().loadAsync('img/faces.png');
window.film=async (who, move, d, hot, close, label, also, stills) => { close||=stills;
  if (also) { const [,rule,key,n]=also.match(/^(\\w+)\\.(\\w+)=(.+)$/); H.HANDLING_RULES[rule][key]=+n; }
  const big=[...BOSSES,...MOBS].find(b => b.kit?.sticks&&(b.kit.id===who||b.id===who)), mob=!big&&MOBS.slice(1).find(m => m.id===who), w=S.WEAPON_IDS.indexOf(who);
  if (!big&&!mob&&w<0) throw new Error('nobody is called '+who);
  let g, x, y; // x strikes, y stands
  if (big) { g=new big.Sim({ seed:5, practice:true }); g.begin([0,0]); while (g.state.phase==='count') g.tick(S.NO_INPUT,S.NO_INPUT); [y,x]=g.state.fighters; }
  else if (mob) { g=new mob.Sim({ practice:true, mob:who, seed:5 }); g.begin([0,0],0); [y,x]=g.state.fighters; }
  else { g=new S.Sim(); g.begin([w,0],0); [x,y]=g.state.fighters; }
  if (!big) { g.state.phase='fight'; g.state.fightTime=5; }
  const m=big?big.kit.M[move]:S.WEAPON_STATS[x.weapon].M[move]; if (!m) throw new Error(who+' has no '+move);
  const first=big?m.hits[0].at:m.hit, last=big?m.hits.at(-1).end:m.end, c=document.querySelector('#c'), v=new FightView(c,figures,faces); await v.prepare?.(); v.R.setPixelRatio(1); v.R.setSize(640,520,false); v.cam.aspect=640/520; v.cam.updateProjectionMatrix();
  v.setMap(g.state.map,false); for (let i=0;i<400&&!v.map;i++) { await new Promise(r => setTimeout(r,50)); v.setMap(g.state.map,false); } if (!v.map) throw new Error('no map');
  const two=document.createElement('canvas'); two.width=stills?1600:close?640:1280; if (stills) two.height=400; else two.height=520; const out=!big&&!mob&&/^(dash|roll)Attack$/.test(move)?move.slice(0,4):'', want=stills?[-1,first*.62,first,last]:[], paint=two.getContext('2d'), back=/^behind/.test(move), pics=[], you=g.state.fighters[0];
  const stand=() => { x.x=x.z=0; x.facing=0; x.state='free'; x.stateTime=0; x.slideLeft=0; y.x=0; y.z=back?-d:d+(out==='roll'?4.3:out?2.3:0); y.facing=back?0:Math.PI; y.health=100; y.posture=0; y.state='free'; y.slideLeft=0; if (big) { x.enraged=!!hot; x.restLeft=1e9; } else x.restLeft=1e9; };
  for (const slow of close?[true]:[false,true]) { stand(); v.snap=true; v.aim={ locked:true, yaw:you.facing, pitch:0 }; let k=0, mid=null, after=0, begun=false;
    for (let i=-18;i<900;i++) {
      if (i===0&&!out) { if (big) g.begins(x,y,move); else g.start(x,move); }
      const keys=out&&i>=0&&!begun?S.packInput({ forward:i<4?1:0, [out]:i<3, attack:i>8&&i%6<3 }):S.NO_INPUT; g.tick(x===g.state.fighters[0]?keys:S.NO_INPUT,x===g.state.fighters[0]?S.NO_INPUT:keys); if (x.state==='attack') begun=true; for (const e of g.events) v.onEvent?.(e); g.events.length=0; y.health=100; y.posture=0; const other=you===y?x:y; v.aim.yaw=Math.atan2(other.x-you.x,other.z-you.z); v.draw(g,null,1,0,1/60,false);
      const t=x.state==='attack'?x.stateTime:-1; if (begun&&(x.state!=='attack'||x.move!==move)) after++; if (i>120&&out&&!begun) throw new Error('no '+move); if (begun&&(after>(close?24:0)||after&&x.state==='attack'||!close&&t>last+(slow?.35:.6))) break;
      if (stills) { if (pics.length) break; if (!want.length) { pics.push(two.toDataURL('image/jpeg',.9)); break; } if (!(i===-1&&want.length===4||begun&&want.length<4&&t>=want[0]-.005)) continue; } if (slow&&!close&&t<first-.75) continue; if (++k%2&&!slow) continue;
      if (close) { const p=v.F[g.state.fighters.indexOf(y)], h=!big?1:{ orc:3.3, paladin:3.1, toast:2.9, shogun:2.5, bullhorn:2.3, wizard:1.3, troll:1.5, chieftain:1.8 }[big.kit.id]||2.1, cam=new T.PerspectiveCamera(36,640/520,.1,900), tone=v.R.getRenderTarget(); if (p) p.root.visible=false; cam.position.set(x.x-1.5*h,1.7*h,x.z+3.1*h); cam.lookAt(x.x,1.15*h,x.z+.1);
        v.R.setRenderTarget(null); v.R.render(v.S,cam); if (stills) { paint.drawImage(c,60,0,520,520,(4-want.length)*400,0,400,400); v.R.setRenderTarget(tone); want.shift(); continue; } paint.drawImage(c,0,0); v.R.setRenderTarget(tone); paint.fillStyle='#fff'; paint.font='800 26px sans-serif'; paint.fillText(label,16,36); pics.push(two.toDataURL('image/jpeg',.86)); continue; }
      paint.drawImage(c,640,0); const cam=new T.PerspectiveCamera(36,640/520,.1,900), z=(x.z+y.z)/2; mid??=z; mid+=(z-mid)*.1; cam.position.set(x.x-(big?(d>5?15:11.5):6.5),big?2.6:1.6,mid); cam.lookAt(x.x,big?1.7:1,mid);
      const tone=v.R.getRenderTarget(); v.R.setRenderTarget(null); v.R.render(v.S,cam); paint.drawImage(c,0,0); paint.fillStyle='#fff'; paint.font='800 20px sans-serif'; paint.fillText(slow?'half speed':'full speed',14,30); v.R.setRenderTarget(tone); pics.push(two.toDataURL('image/jpeg',.86)); } }
  return pics; };
window.ok=1</script>`;

const TYPES={ '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css' };
const sides=[...(before?[['before',before]]:[]),['after',here],...(close&&also?[['also',here]]:[])], clips=wanted.map(r => { const [who,move,d,hot]=r.split(','); return { who, move, d:+d||2.5, hot:+hot||0, name:`${who}-${move}${hot==='1'?'-hot':''}` }; });
const browser=await chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] }); let failed=0;
try {
  for (const [side,root] of sides) { const where=scriptsIn(root), pageOf=PAGE.replaceAll(/'\.\/js\/(?:[\w-]+\/)*([\w-]+)\.js'/g,(_, name) => `'./${where[name]}'`); fs.mkdirSync(path.join(out,side),{ recursive:true });
    for (const c of clips) { const page=await browser.newPage(), wrong=[]; page.on('pageerror',e => wrong.push(e.message)); page.setDefaultTimeout(+process.env.MOST||180000);
      try {
        await page.route('**/*',q => { const u=decodeURIComponent(new URL(q.request().url()).pathname); if (u==='/') return q.fulfill({ contentType:'text/html', body:pageOf }); const f=path.join(root,u); return f.startsWith(root+path.sep)&&fs.existsSync(f)?q.fulfill({ contentType:TYPES[path.extname(f)]||'application/octet-stream', body:fs.readFileSync(f) }):q.fulfill({ status:404, body:'' }); });
        await page.goto('http://film/'); await page.waitForFunction('window.ok'); const pics=await page.evaluate(a => film(...a),[c.who,c.move,c.d,c.hot,close,side==='also'?also:side,side==='also'?also:'',stills]); if (stills) { fs.writeFileSync(path.join(out,side,c.name+'.jpg'),Buffer.from(pics[0].split(',')[1],'base64')); console.log(side,c.name); await page.close(); continue; } if (close) pics.unshift(...pics.filter((_,i) => i%2===0)); // full speed first
        const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'film-')); pics.forEach((u,i) => fs.writeFileSync(path.join(tmp,`${String(i).padStart(4,'0')}.jpg`),Buffer.from(u.split(',')[1],'base64')));
        const file=path.join(out,side,c.name+'.mp4'), e=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate','30','-i',path.join(tmp,'%04d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','25','-movflags','+faststart',file],{ encoding:'utf8' });
        fs.rmSync(tmp,{ recursive:true, force:true }); if (e.status!==0) throw new Error('ffmpeg: '+(e.stderr||e.error));
        console.log(side,c.name,pics.length,'frames');
      } catch (e) { failed++; console.log(side,c.name,'FAILED',e.message.split('\n')[0],wrong.join(' | ')); }
      await page.close(); }
  }
} finally { await browser.close(); }

if (stills) { for (const c of clips) spawnSync('ffmpeg',['-y','-loglevel','error',...sides.flatMap(([s]) => ['-i',path.join(out,s,c.name+'.jpg')]),...(sides.length>1?['-filter_complex','vstack=inputs='+sides.length]:[]),path.join(out,c.name+'.jpg')]); process.exit(failed?1:0); }
const one=close&&sides.length>1; if (one) for (const c of clips) { const e=spawnSync('ffmpeg',['-y','-loglevel','error',...sides.flatMap(([s]) => ['-i',path.join(out,s,c.name+'.mp4')]),'-filter_complex','hstack=inputs='+sides.length,'-pix_fmt','yuv420p','-crf','25','-movflags','+faststart',path.join(out,c.name+'.mp4')],{ encoding:'utf8' }); if (e.status!==0) { failed++; console.log(c.name,'FAILED',e.stderr); } }
const esc=s => s.replace(/[&<>"]/g,q => `&#${q.charCodeAt(0)};`);
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Before and after</title>
<style>:root{color-scheme:dark}body{margin:0 auto;max-width:1280px;padding:16px;background:#1e1b2e;color:#f6f1e4;font:500 17px/1.5 system-ui,sans-serif}video{display:block;width:100%;border-radius:10px;margin:0 0 6px}h2{margin:28px 0 8px;font-size:22px}p{margin:0 0 4px}</style>
<h1>${before?'Before and after':'Clips'}</h1><p>Each clip runs at full speed and then at half speed, ${close?'near and from ahead':'from the side and as the player sees it'}.</p>
${clips.map((c,i) => `<h2>${i+1}. ${esc(c.who)}: ${esc(c.move)}</h2>`+(one?[['.']]:sides).map(([side]) => `${before&&!one?`<p>${side}</p>`:''}<video src="${side}/${esc(c.name)}.mp4" controls muted loop autoplay playsinline></video>`).join('')).join('\n')}
`);
console.log(path.join(out,'index.html'),failed?`(${failed} failed)`:''); process.exitCode=failed?1:0;
