import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadActiveProject } from './active-project';

describe('loadActiveProject', () => {
  it('uses a minimal adapter when no project module is configured', () => {
    expect(loadActiveProject(undefined)).toEqual({ name: 'minimal' });
  });

  it('loads a configured CommonJS project adapter', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-project-'));
    const modulePath = path.join(cwd, 'project.cjs');
    fs.writeFileSync(modulePath, "module.exports = { default: { name: 'sample' } };");

    expect(loadActiveProject(modulePath).name).toBe('sample');
  });

  it('rejects modules without a named adapter', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-project-'));
    const modulePath = path.join(cwd, 'project.cjs');
    fs.writeFileSync(modulePath, 'module.exports = { default: {} };');

    expect(() => loadActiveProject(modulePath)).toThrow(/valid project adapter/i);
  });
});
