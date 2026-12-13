import { describe, expect, test } from 'vitest';
import { schema } from './schema.js';

const guild = schema.object({
  id: schema.string(),
  enabled: schema.boolean(),
  language: schema.oneOf(['en', 'fr']),
  topics: schema.array(schema.string()),
  wait: schema.optional(schema.number()),
  ad: schema.nullable(schema.record()),
});

const VALID = { id: 'guild_1', enabled: true, language: 'fr', topics: ['a'], ad: null };

describe('a schema', () => {
  test('accepts a value that matches, extra fields included', () => {
    expect(guild.accepts({ ...VALID, wait: 30, ad: { id: 'ad_1' }, added: 'later' })).toBe(true);
    expect(guild.accepts(VALID)).toBe(true);
  });

  test.each([
    ['a missing field', { ...VALID, id: undefined }],
    ['a field of the wrong type', { ...VALID, enabled: 'yes' }],
    ['a value outside the allowed ones', { ...VALID, language: 'xx' }],
    ['a list with a wrong entry', { ...VALID, topics: ['a', 1] }],
    ['a list given as an object', { ...VALID, topics: {} }],
    ['an optional field of the wrong type', { ...VALID, wait: '30' }],
    ['a number that is not finite', { ...VALID, wait: Number.NaN }],
    ['a nullable field left out', { ...VALID, ad: undefined }],
    ['an object given as a list', { ...VALID, ad: [] }],
    ['a list in place of the object', [VALID]],
    ['nothing at all', undefined],
  ])('refuses %s', (_, value) => {
    expect(guild.accepts(value)).toBe(false);
  });

  test('nothing accepts only the absence of a value', () => {
    expect(schema.nothing().accepts(undefined)).toBe(true);
    expect(schema.nothing().accepts(null)).toBe(false);
  });
});
