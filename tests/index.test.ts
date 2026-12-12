import { expect, test } from 'vitest';
import { PACKAGE_NAME } from '../src/index.js';

test('exposes the published package name', () => {
  expect(PACKAGE_NAME).toBe('@discorads/sdk');
});
