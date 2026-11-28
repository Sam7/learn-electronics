// Match the proposed bounded contexts in docs/architecture/overview.md.
// E-001 verifies these rules with intentional positive and negative fixtures.
const modules = {
  'domain/circuit': [],
  'domain/learning': ['domain/circuit'],
  application: ['domain/circuit', 'domain/learning'],
  adapters: ['domain/circuit', 'domain/learning', 'application'],
  ui: ['domain/circuit', 'domain/learning', 'application'],
  curriculum: ['domain/circuit', 'domain/learning'],
  app: ['domain/circuit', 'domain/learning', 'application', 'adapters', 'ui', 'curriculum'],
};
const prefix = (name) => `^src/${name}/`;
const moduleNames = Object.keys(modules);
const forbidden = [
  { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
  { name: 'no-unresolved', severity: 'error', from: {}, to: { couldNotResolve: true } },
  ...moduleNames.flatMap((owner) => moduleNames.filter((target) => target !== owner).map((target) => ({
    name: `${owner.replace('/', '-')}-${target.replace('/', '-')}-${modules[owner].includes(target) ? 'public-only' : 'forbidden'}`,
    severity: 'error',
    from: { path: prefix(owner) },
    to: modules[owner].includes(target)
      ? { path: prefix(target), pathNot: `^src/${target}/index[.](ts|tsx)$` }
      : { path: prefix(target) },
  }))),
  { name: 'domain-no-framework', severity: 'error', from: { path: '^src/domain/' },
    to: { path: '(^|/)node_modules/(react|react-dom|eecircuit-engine|vite|@vitejs/[^/]+)(/|$)' } },
  { name: 'module-no-main-entry', severity: 'error', from: { path: '^src/(domain|application|adapters|ui|curriculum|app)/' }, to: { path: '^src/main[.]tsx$' } },
];
module.exports = { forbidden, options: { tsConfig: { fileName: 'tsconfig.json' }, tsPreCompilationDeps: true, doNotFollow: { path: 'node_modules' } } };
