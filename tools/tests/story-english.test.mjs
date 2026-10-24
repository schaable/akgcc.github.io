import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const code = await readFile(new URL('../../js/story-english.js', import.meta.url), 'utf8');
const element = () => ({ innerHTML: '', textContent: '', classList: { add() {}, contains() { return false; } },
  setAttribute() {}, append() {}, addEventListener() {}, querySelector() { return element(); } });

// Exercise the production source fetch/alignment path used by review notes.
async function pairedEnglish(spanish, english) {
  const context = vm.createContext({ fetch: async () => ({ ok: true, text: async () => english }),
    document: { createElement: element } });
  vm.runInContext(code, context);
  let note;
  const comparison = context.createEnglishComparison(spanish, 'https://example.test/story.txt', {
    renderText() {}, onLayout() {}, review: { attach(box, metadata) { note = metadata; } },
  });
  comparison.attach(element(), { indexes: [0] });
  return note.getEnglish();
}

test('classic English comparison accepts numbered display labels and protects resource IDs', async (t) => {
  await t.test('translated title with the same numbered character', async () => {
    assert.equal(await pairedEnglish('[name="Señor Yeti #1"] Hola.', '[name="Mr. Yeti #1"] Hello.'), ' Hello.');
  });
  for (const [name, spanish, english] of [
    ['Character sprite', '[Character(name="char_017_homura_3#5")]', '[Character(name="char_017_homura_3#6")]'],
    ['bare asset-like name', '[name="npc_foo#1"] Hola.', '[name="npc_foo#2"] Hello.'],
    ['dollar reference', '[name="$voice #1"] Hola.', '[name="$other #1"] Hello.'],
    ['numbered Character resource', '[Character(name="Señor Yeti #1")]', '[Character(name="Mr. Yeti #1")]'],
    ['branch values', '[Decision(options="Sí", values="1")]', '[Decision(options="Yes", values="2")]'],
  ]) await t.test(name, async () => {
    await assert.rejects(pairedEnglish(spanish, english), /El original cambió/);
  });
});
