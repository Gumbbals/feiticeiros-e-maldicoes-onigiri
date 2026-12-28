import base from './playwright.config';
export default { ...base, testDir: 'tests/e2e-conta', workers: 1, timeout: 90_000, reporter: [['list'], ['json', { outputFile: 'relatorios/e2e-conta.json' }]] } as typeof base;
