import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
export default defineConfig({
  plugins: [vue()],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 600 },
  test: { environment: 'happy-dom', include: ['tests/unit/**/*.test.ts'], coverage: { include: ['src/regras/**', 'src/documentos/**'], reporter: ['text', 'json-summary'], thresholds: { lines: 85 } } },
});
