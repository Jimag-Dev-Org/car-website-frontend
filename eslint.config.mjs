import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Images are served and cached by CloudFront. next/image would
    // proxy every photo back through this server instead.
    rules: { '@next/next/no-img-element': 'off' },
  },
  globalIgnores(['.next/**', 'next-env.d.ts', 'node_modules/**']),
]);
