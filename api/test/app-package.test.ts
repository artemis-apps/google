import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppPackageSchema } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { googleManifest } from '../src/google.manifest';

/** The app's folder: its package file (each release names its runtime and bundle there). */
const APP_FOLDER = resolve(import.meta.dirname, '../..');

describe('the package file', () => {
  // Before its first release, it names no runtime nor bundle yet.
  const source = AppPackageSchema.partial({ runtime: true, bundle: true }).parse(
    JSON.parse(readFileSync(resolve(APP_FOLDER, 'ismou-app.json'), 'utf8')),
  );

  it('describes this app, and ships its icon', () => {
    expect(source.id).toBe(googleManifest.id);
    expect(readFileSync(resolve(APP_FOLDER, source.icon ?? ''), 'utf8')).toContain('<svg');
  });
});
