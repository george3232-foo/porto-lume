import { build } from 'esbuild';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dest = await mkdtemp(join(tmpdir(), 'porto-test-'));
try {
  for (const spec of process.argv.length > 2 ? process.argv.slice(2) : ['test.mjs', 'test-game.mjs']) {
    const js = await build({
      entryPoints: [spec],
      bundle: true,
      platform: 'node',
      format: 'esm',
      write: false,
      logLevel: 'warning',
    });
    const path = join(dest, spec);
    await writeFile(path, js.outputFiles[0].contents);
    await import(pathToFileURL(path));
  }
} finally {
  await rm(dest, { force: true, recursive: true });
}
