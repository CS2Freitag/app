import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function cleanDistUnusedAssets(distDir) {
  const removed = [];
  const targets = [
    path.join(distDir, 'assets', 'aistudio'),
    path.join(distDir, 'manifest.webmanifest'),
  ];

  for (const target of targets) {
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
      removed.push(target);
    }
  }

  return removed;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const distDir = path.resolve(__dirname, '..', 'dist');
  const removed = cleanDistUnusedAssets(distDir);
  if (removed.length > 0) {
    console.log('Cleaned unused build artifacts:', removed.map((p) => path.relative(path.resolve(__dirname, '..'), p)).join(', '));
  }
}
