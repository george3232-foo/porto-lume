// Run with node web/scripts/check-audio.mjs. TMPDIR selects the disposable profile's parent.
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const bundle = await build({
  entryPoints: [join(import.meta.dirname, 'audio-probe.ts')],
  bundle: true,
  write: false,
  globalName: 'probe',
});
const profile = await mkdtemp(join(tmpdir(), 'porto-audio-'));
const browser = spawn(
  process.env.CHROMIUM || 'chromium',
  [
    '--headless',
    '--disable-gpu',
    '--disable-background-networking',
    '--no-first-run',
    '--disable-extensions',
    '--renderer-process-limit=1',
    `--user-data-dir=${profile}`,
    '--remote-debugging-pipe',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
);
const exited = once(browser, 'exit').catch(() => {});
let diagnostics = '';
browser.stderr.on('data', (chunk) => {
  diagnostics = (diagnostics + chunk).slice(-2000);
});
// Private, NUL-delimited DevTools pipe; no listening port or shared browser session.
const input = browser.stdio[3],
  output = browser.stdio[4].setEncoding('utf8')[Symbol.asyncIterator]();
let seq = 0,
  pending = '';
input.on('error', (err) => {
  diagnostics += err.message;
});
async function send(method, params = {}, sessionId) {
  const id = ++seq;
  input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  for (;;) {
    const split = pending.indexOf('\0');
    if (split < 0) {
      const { value, done } = await output.next();
      if (done) throw Error(`Chromium exited: ${diagnostics}`);
      pending += value;
      continue;
    }
    const msg = JSON.parse(pending.slice(0, split));
    pending = pending.slice(split + 1);
    if (msg.id !== id) continue;
    if (msg.error) throw Error(msg.error.message);
    return msg.result;
  }
}
const timeout = setTimeout(() => browser.kill(), 60000);
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const { result, exceptionDetails } = await send(
    'Runtime.evaluate',
    { expression: bundle.outputFiles[0].text + '\nprobe.run()', awaitPromise: true, returnByValue: true },
    sessionId,
  );
  if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  console.table(result.value);
} finally {
  clearTimeout(timeout);
  browser.kill();
  input.destroy();
  browser.stdio[4].destroy();
  await exited;
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
