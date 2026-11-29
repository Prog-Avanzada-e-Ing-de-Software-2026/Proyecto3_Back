import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    setupFiles: ['./test/support/env.ts'],
    // MikroORM resolves `entitiesTs` with a native dynamic import, outside
    // Vite's transform graph. Without a TypeScript loader in the worker,
    // Node's type stripping rejects the legacy decorators of `*.entity.ts` and `*.vo.ts`.
    pool: 'forks',
    execArgv: ['--import', '@swc-node/register/esm-register'],
  },
});
