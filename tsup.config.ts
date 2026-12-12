import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', 'discordjs/index': 'src/discordjs/index.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'node22',
});
