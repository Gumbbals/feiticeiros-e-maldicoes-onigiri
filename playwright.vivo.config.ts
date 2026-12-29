import base from './playwright.config';
export default { ...base, testDir: 'tests/vivo', webServer: undefined, retries: 2, reporter: 'list', use: { ...base.use, baseURL: process.env.SITE || 'https://feiticeiros-e-maldicoes-online-onigiri.web.app' } } as typeof base;
