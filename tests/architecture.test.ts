import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const SOURCE = resolve(import.meta.dirname, '../src');

const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  core: ['core/'],
  ads: ['core/', 'ads/'],
  guilds: ['core/', 'ads/wait.store.ts', 'guilds/'],
  client: ['core/', 'ads/', 'guilds/', 'client/'],
  discordjs: ['discordjs/', 'core/result.ts', 'index.ts'],
};

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sourceFiles(join(directory, entry.name)) : [join(directory, entry.name)],
  );
}

function productionFiles(directory: string): string[] {
  return sourceFiles(directory).filter((file) => !file.endsWith('.test.ts'));
}

function localImports(file: string): string[] {
  const specifiers = readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g);
  return [...specifiers].map(([, specifier = '']) =>
    relative(SOURCE, resolve(dirname(file), specifier)).replace(/\.js$/, '.ts'),
  );
}

function forbiddenImports(layer: string): string[] {
  const allowed = ALLOWED[layer] ?? [];
  return productionFiles(join(SOURCE, layer)).flatMap((file) =>
    localImports(file)
      .filter((target) => !allowed.some((prefix) => target.startsWith(prefix)))
      .map((target) => `${relative(SOURCE, file)} -> ${target}`),
  );
}

describe('the layers of the source', () => {
  test.each(Object.keys(ALLOWED))('%s only imports the layers it may', (layer) => {
    expect(forbiddenImports(layer)).toEqual([]);
  });

  test('every folder of the source is a layer of the table', () => {
    const folders = readdirSync(SOURCE, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    expect(folders.sort()).toEqual(Object.keys(ALLOWED).sort());
  });
});
