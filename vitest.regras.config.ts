import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/regras-firestore/**/*.test.ts'], environment: 'node', testTimeout: 20_000, reporters: ['default', 'json'], outputFile: { json: 'relatorios/regras-firestore.json' } } });
