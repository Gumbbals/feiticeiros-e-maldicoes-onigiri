import ts from 'typescript-eslint';
const G = Object.fromEntries('window document location history navigator localStorage indexedDB crypto fetch console setTimeout clearTimeout requestAnimationFrame cancelAnimationFrame innerWidth innerHeight devicePixelRatio scrollX scrollY scrollTo addEventListener URL Blob File TextDecoder TextEncoder FormData CSS Option BroadcastChannel IntersectionObserver ResizeObserver MutationObserver structuredClone createImageBitmap Uint8Array Uint32Array globalThis Image btoa atob queueMicrotask __VERSAO_SITE__ process HTMLElement'.split(' ').map(x => [x, 'readonly']));
export default ts.config(
  { ignores: ['dist', 'node_modules', 'coverage', 'relatorios', 'test-results', 'playwright-report', 'public', 'src/site/icones.js'] },
  ...ts.configs.recommended.map(c => ({ ...c, files: ['**/*.ts'] })),
  { files: ['**/*.{js,mjs}'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: G }, rules: { 'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }], 'no-dupe-keys': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error', 'no-redeclare': 'error', 'no-func-assign': 'error' } },
  { files: ['src/site/forja-motor.js', 'src/site/contas-criatura.js'], rules: { 'no-unused-vars': 'off' } },
);
