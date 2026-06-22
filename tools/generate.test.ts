import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { generate } from './generate';

describe('generate', () => {
  it.each([
    ['page', 'Login', 'pages/login.page.ts', 'export class LoginPage'],
    ['flow', 'Checkout', 'flows/checkout.flow.ts', 'export class CheckoutFlow'],
    ['spec', 'checkout', 'tests/checkout.spec.ts', "test('checkout'"],
  ] as const)('generates a %s skeleton', (kind, name, relativePath, content) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-generate-'));

    const generatedPath = generate(kind, name, cwd);

    expect(generatedPath).toBe(path.join(cwd, relativePath));
    expect(fs.readFileSync(generatedPath, 'utf8')).toContain(content);
  });

  it('refuses to overwrite an existing file', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-generate-'));
    generate('page', 'Login', cwd);

    expect(() => generate('page', 'Login', cwd)).toThrow(/already exists/i);
  });

  it('rejects unsafe names', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-generate-'));
    expect(() => generate('page', '../Login', cwd)).toThrow(/letters and numbers/i);
  });
});
