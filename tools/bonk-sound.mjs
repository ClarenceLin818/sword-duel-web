// The bonk of a thrown weapon that brings a fallen friend back, in a Run: a hollow knock on a wooden bowl, whose tone drops at once, with a small springy wobble after it. Computed from sines and noise, nothing recorded.
// node tools/bonk-sound.mjs OUT.wav, then: ffmpeg -i OUT.wav -ar 32000 -ac 1 -sample_fmt s16 sounds/bonk1.flac
import fs from 'node:fs';
const R=48000, N=Math.round(.75*R), out=new Float64Array(N); let seed=7; const noise=() => { seed=Math.imul(seed^seed>>>15,1|seed)+0x6D2B79F5|0; return seed/2147483648; };
// One tone: from, to: its pitch at the start and where it settles, over so many seconds. fades: seconds until it is down to a third. late: when it begins.
const tone=(loud, from, to, over, fades, late=0, wobble=null) => { let a=0; for (let i=Math.round(late*R);i<N;i++) { const t=i/R-late; let f=to+(from-to)*Math.exp(-t/over); if (wobble) f*=1+wobble[0]*Math.exp(-t/wobble[2])*Math.sin(2*Math.PI*wobble[1]*t); a+=2*Math.PI*f/R; out[i]+=loud*Math.sin(a)*Math.min(1,t/.0015)*Math.exp(-t/fades); } };
tone(1,760,395,.016,.085); tone(.42,1500,1035,.010,.035); tone(.16,2650,2210,.008,.018); // the bowl
tone(.75,210,118,.020,.060); // the weight behind it
tone(.20,330,470,.10,.16,.055,[.13,15,.22]); // the spring
let low=0; for (let i=0;i<.012*R;i++) { low+=.35*(noise()-low); out[i]+=.8*low*Math.exp(-i/R/.003); } // the knock itself
const top=out.reduce((m,x) => Math.max(m,Math.abs(x)),0), w=Buffer.alloc(44+N*2); w.write('RIFF',0); w.writeUInt32LE(36+N*2,4); w.write('WAVEfmt ',8); w.writeUInt32LE(16,16); w.writeUInt16LE(1,20); w.writeUInt16LE(1,22); w.writeUInt32LE(R,24); w.writeUInt32LE(R*2,28); w.writeUInt16LE(2,32); w.writeUInt16LE(16,34); w.write('data',36); w.writeUInt32LE(N*2,40);
out.forEach((x,i) => w.writeInt16LE(Math.round(Math.tanh(1.25*x/top)/Math.tanh(1.25)*.85*32767*Math.min(1,(N-i)/(.03*R))),44+i*2)); fs.writeFileSync(process.argv[2],w);
