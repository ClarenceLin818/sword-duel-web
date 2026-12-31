// For slow tests of a single map: test('…',due('castle'),() => { … }). `npm test` and GitHub run them always; `npm run test:quick` only if a file of that map has changed (tools/changed-maps.mjs says which are its own), or one of the other files named here, without .js.
// MAPS: what has changed, set by tools/test-quick.mjs. Without it everything is due.
const now=process.env.MAPS?.split(' ');
export const due=(...names) => !now||names.some(n => now.includes(n))?{}:{ skip:`only after a change to ${names.join(' or ')}` };
