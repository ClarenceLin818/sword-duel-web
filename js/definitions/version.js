// The number of this version. It stands in one place only, in index.html (data-version), from where the page also takes it for the name of
// every file. The tests and tools have no page and read it from there.
const pageData = globalThis.document?.documentElement?.dataset;
export const VERSION = pageData?.version
  ? +pageData.version
  : +/data-version="(\d+)"/.exec(process.getBuiltinModule('fs').readFileSync(new URL('../../index.html', import.meta.url), 'utf8'))[1];
