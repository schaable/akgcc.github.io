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

test('classic Scout choice notes override the Doctor default without changing options or references', async () => {
  const spanish = '[Decision(options="—Scout.;¿Acaso los mercenarios no usan nombres clave, Garcin?",values="1;2")]';
  const english = '[Decision(options="—Scout.;Don\'t mercenaries also use codenames, Garcin?",values="1;2")]';
  const context = vm.createContext({ fetch: async () => ({ ok: true, text: async () => english }),
    document: { createElement: element } });
  vm.runInContext(code, context);
  const box = element();
  box.classList.contains = (name) => name === 'doctor';
  box.querySelectorAll = () => [element(), element()];
  let note;
  const comparison = context.createEnglishComparison(spanish, '/original.txt', {
    renderText() {}, onLayout() {}, review: { attach(_, metadata) { note = metadata; } },
    story: { key: 'activities/act9d0/level_act9d0_05_beg', code: 'DM-7' },
  });
  comparison.attach(box, { indexes: [0], field: 'options', speaker: 'Scout' });
  assert.equal(note.speaker, 'Scout');
  assert.equal(note.lines.join(','), '1');
  assert.equal(note.spanish, '—Scout.;¿Acaso los mercenarios no usan nombres clave, Garcin?');
  assert.equal(await note.getEnglish(), "—Scout.;Don't mercenaries also use codenames, Garcin?");
  comparison.attach(box, { indexes: [0], field: 'options' });
  assert.equal(note.speaker, 'Doctor');
});
