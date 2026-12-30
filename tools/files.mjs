// Writes the list of scripts in index.html, which gives each of them the number of the version: node tools/files.mjs. test/files.test.mjs says when it is out of date.
import fs from 'node:fs';
const page=new URL('../index.html',import.meta.url), all=fs.readdirSync(new URL('../js/',import.meta.url)).filter(f => f.endsWith('.js')).map(f => f.slice(0,-3)).sort().join(' ');
const was=fs.readFileSync(page,'utf8'), now=was.replace(/files='[^']*'/,`files='${all}'`); if (now!==was) fs.writeFileSync(page,now); console.log(`${all.split(' ').length} scripts, ${now===was?'nothing to change':'list renewed'}`);
