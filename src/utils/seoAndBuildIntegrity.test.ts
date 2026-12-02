import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanDistUnusedAssets } from '../../scripts/clean-dist.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

test('sitemap.xml lists only the 8 Help images plus 2 showcase images and all exist in public/', () => {
  const sitemap = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
  const imageLocs = [...sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);

  const expectedFilenames = [
    'showcase-overview.png',
    'showcase-editor.png',
    'bild1.png',
    'bild2.png',
    'bild3.png',
    'bild4.png',
    'bild5.png',
    'bild6.png',
    'bild7.png',
    'bild8.png',
  ].sort();

  const actualFilenames = imageLocs
    .map((url) => url.replace('https://cs2freitag.github.io/app/', ''))
    .sort();

  assert.deepEqual(actualFilenames, expectedFilenames);
  for (const rel of actualFilenames) {
    assert.equal(
      fs.existsSync(path.join(PUBLIC_DIR, rel)),
      true,
      `Missing sitemap image in public/: ${rel}`
    );
  }
});

test('public/manifest.json stays valid and all referenced PWA assets exist in public/', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'manifest.json'), 'utf8'));
  assert.equal(manifest.id, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) {
    const cleanRel = icon.src.replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(PUBLIC_DIR, cleanRel)), true, `Missing icon: ${cleanRel}`);
  }
  for (const shot of manifest.screenshots) {
    const cleanRel = shot.src.replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(PUBLIC_DIR, cleanRel)), true, `Missing screenshot: ${cleanRel}`);
  }
});

test('cleanDistUnusedAssets removes assets/aistudio and manifest.webmanifest while keeping manifest.json', () => {
  const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'cs2-dist-test-'));
  try {
    const aistudioDir = path.join(tmpDist, 'assets', 'aistudio');
    fs.mkdirSync(aistudioDir, { recursive: true });
    fs.writeFileSync(path.join(aistudioDir, 'leak.png'), 'x');
    fs.writeFileSync(path.join(tmpDist, 'manifest.webmanifest'), '{}');
    fs.writeFileSync(path.join(tmpDist, 'manifest.json'), '{"id":"./"}');

    cleanDistUnusedAssets(tmpDist);

    assert.equal(fs.existsSync(aistudioDir), false);
    assert.equal(fs.existsSync(path.join(tmpDist, 'manifest.webmanifest')), false);
    assert.equal(fs.existsSync(path.join(tmpDist, 'manifest.json')), true);
  } finally {
    fs.rmSync(tmpDist, { recursive: true, force: true });
  }
});
