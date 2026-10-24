import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const run = promisify(execFile);
const cli = fileURLToPath(new URL('../verify-es.mjs', import.meta.url));

test('verification preserves English choices while accepting unused source values', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'verify-es-'));
  try {
    await mkdir(join(cwd, 'gamedata/es_ES/story'), { recursive: true });
    // Exercise the actual CLI offline, with only its English fetch replaced.
    const preload = join(cwd, 'fetch.mjs');
    await writeFile(preload, `import { readFile } from 'node:fs/promises';
globalThis.fetch = async () => new Response(await readFile('en.txt', 'utf8'));
`);
    const decision = (options, values) => `[Decision(options="${options}", values="${values}")]\n[Predicate(references="1")]\nBlaze`;
    const cases = [
      ['single option with surplus values', decision('The usual, or...?', '1;2;3'), decision('¿La de siempre, o...?', '1;2;3'), true],
      ['ordinary multiple options', decision('Yes;No', '1;2'), decision('Sí;No', '1;2'), true],
      ['removed English option', decision('Yes;No', '1;2;3'), decision('Sí', '1;2;3'), false],
      ['added option using a surplus value', decision('Yes', '1;2;3'), decision('Sí;No', '1;2;3'), false],
      ['not enough branch values', decision('Yes;No', '1'), decision('Sí;No', '1'), false],
      ['changed source values', decision('Yes', '1;2;3'), decision('Sí', '1'), false],
    ];
    for (const [name, en, es, valid] of cases) await t.test(name, async () => {
      await writeFile(join(cwd, 'en.txt'), en);
      await writeFile(join(cwd, 'gamedata/es_ES/story/scene.txt'), es);
      let output, code = 0;
      try { output = (await run(process.execPath, ['--import', preload, cli, '--keys=scene'], { cwd })).stdout; }
      catch (error) { code = error.code; output = error.stdout; }
      assert.equal(code, valid ? 0 : 1, output);
      assert.match(output, valid ? /\nPASS\n/ : /\nFAIL\n/);
    });
  } finally { await rm(cwd, { recursive: true, force: true }); }
});
