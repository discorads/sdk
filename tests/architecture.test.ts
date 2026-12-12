import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const SOURCE = resolve(import.meta.dirname, '../src');

const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  core: ['core/'],
  resources: ['core/', 'resources/'],
  discordjs: ['discordjs/', 'core/result.ts', 'index.ts'],
};

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sourceFiles(join(directory, entry.name)) : [join(directory, entry.name)],
  );
}

function localImports(file: string): string[] {
  const specifiers = readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g);
  return [...specifiers].map(([, specifier = '']) =>
    relative(SOURCE, resolve(dirname(file), specifier)).replace(/\.js$/, '.ts'),
  );
}

function forbiddenImports(layer: string): string[] {
  const allowed = ALLOWED[layer] ?? [];
  return sourceFiles(join(SOURCE, layer)).flatMap((file) =>
    localImports(file)
      .filter((target) => !allowed.some((prefix) => target.startsWith(prefix)))
      .map((target) => `${relative(SOURCE, file)} -> ${target}`),
  );
}

describe('the layers of the source', () => {
  test('core depends on nothing but itself', () => {
    expect(forbiddenImports('core')).toEqual([]);
  });

  test('resources depend on core only', () => {
    expect(forbiddenImports('resources')).toEqual([]);
  });

  test('the discord.js adapter goes through the public entry and the result helpers', () => {
    expect(forbiddenImports('discordjs')).toEqual([]);
  });
});
