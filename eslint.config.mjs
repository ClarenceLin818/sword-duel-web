// npm run lint: finds names that don't exist and other plain mistakes that JavaScript only reports when a player gets there. Only errors, nothing about style.
const browser='window document location localStorage navigator fetch console performance setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame queueMicrotask URL URLSearchParams Blob AudioContext OfflineAudioContext Image Audio HTMLElement ResizeObserver addEventListener removeEventListener dispatchEvent matchMedia innerWidth innerHeight devicePixelRatio crypto WebSocket RTCPeerConnection Response TextDecoder TextEncoder atob btoa structuredClone history screen getComputedStyle getSelection Event KeyboardEvent Worker Path2D process setImmediate film',
  node='process Buffer URL console performance setTimeout clearTimeout setInterval clearInterval structuredClone fetch', all=names => Object.fromEntries(names.split(' ').map(n => [n,'readonly']));
const rules=Object.fromEntries('no-undef no-const-assign no-import-assign no-func-assign no-class-assign no-dupe-keys no-dupe-args no-dupe-class-members no-dupe-else-if no-duplicate-case no-unreachable no-self-assign no-unsafe-negation no-unsafe-finally no-this-before-super constructor-super valid-typeof use-isnan no-invalid-regexp'.split(' ').map(r => [r,'error']));
export default [
  { ignores:['vendor/','node_modules/'] },
  { linterOptions:{ reportUnusedDisableDirectives:'off' } },
  { files:['js/**/*.js'], languageOptions:{ globals:all(browser) }, rules },
  { files:['test/**/*.js','test/**/*.mjs','tools/**/*.mjs','*.mjs'], languageOptions:{ globals:all(node+' '+browser) }, rules } ];
