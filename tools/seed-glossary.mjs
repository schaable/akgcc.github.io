#!/usr/bin/env node
// Seed tools/glossary.es.json for the Spanish translation pipeline.
//
//   node tools/seed-glossary.mjs           # write glossary.es.json (merges, keeps
//                                          # any hand-added terms/overrides already there)
//
// Policy (confirmed): keep operator/faction proper nouns in English; translate
// common nouns and role/class words. So:
//   - every operator/npc `name` + `appellation` from character_table -> doNotTranslate
//   - curated story-NPC codenames + faction names             -> doNotTranslate
//   - class labels (from js/util.js CLASS_MAPPING) + role phrases + lore -> terms
//
// Re-running is safe: existing `terms` and `overrides` in the file are preserved;
// the auto-derived doNotTranslate set is regenerated and merged with the curated one.

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "glossary.es.json");
const EN_BASE =
  "https://raw.githubusercontent.com/ArknightsAssets/ArknightsGamedata/master/en";

// Story-only NPCs / factions / proper nouns not in the playable character_table.
// Kept verbatim in Spanish (the "keep English codenames" decision).
const CURATED_DNT = [
  "Andrey Fyodorovich Ostrovsky",
  "Rublev",
  "Confessarius",
  "Londinium",
  "Garcin",
  "Taba",
  "Valendan",
  "Cautus",
  "Theresa",
  "Rim Billiton",
  "Babel",
  "Scar Market",
  // Prologue + Chapter 1 speaking NPCs
  "Ace", "Mephisto", "Talulah", "FrostNova", "Frostnova", "Skullshatterer",
  "Kal'tsit", "Closure", "Doctor", "Faust", "Patriot", "Scout",
  // factions / orgs / places
  "Reunion", "Rhodes Island", "Ursus", "Lungmen", "Victoria", "Yeti Squadron", "Yetis",
  // "Children of Ursus" (act10d5) speaking NPCs — story-only, so they are not in
  // character_table and would be dropped by a re-seed if they lived only in the JSON
  "Natalya", "Rosalind", "Sonya", "Valery", "Anna", "Pavel", "Lada", "Nikola",
  "Tatyana", "Anton", "Andrey", "Viktor", "Compass",
  // Chapter 5 personal names, call signs, and places
  "Beatrix Schwire", "XR02", "Ochre", "Spring City", "Floria County", "Muk Wo",
  "Ah Faat", "Sam Cheong Chai", "Chung Shui", "Hannya", "Oni",
  "Yan", "Tai Bo", "Paci Plaza", "Swarovski Crystal",
  "Hua Shui", "Causeway Bell", "Ha Wan", "Front Bay", "Scorpio Palace",
  "Sheung Wan", "Goodie Foodie",
  "Fumizuki", "Bad Guy", "Witte", "Kashchey", "Tal",
  // Operational Intelligence: The Anonymous Ones' War
  "Buldrokkas'tee", "Barclay", "Semyon", "Alyosha", "Britt", "Kazimierz", "Kazdel",
  "Slink", "Pter", "Scorpion", "Leafa", "Milim", "Tipsy", "Slanna", "Mimi",
  "Mary", "Thumbtack", "Mudflower", "Macron",
  "Silverlance", "Northern Tundra Guerrillas", "Pegasus Order of Knighthood",
  // Operational Intelligence: Sniper Training
  "Blacksteel", "Laterano",
  // Operational Intelligence: Survival Notorization
  "Dürrenmatt", "Siracusa", "Vulpo",
  // Operational Intelligence: After-class Homework (nicknames)
  "MuMu", "Iffy", "Sari", "Red",
  // Operational Intelligence: Polaris
  "Simone", "Maggie", "Infy", "Rhine Lab", "Sami", "Northlands", "Bolívar", "Iberia",
  // Operational Intelligence: Among the Light and the Dust
  "Sargon",
  // Chapter 6: Deadlock, historical names and publications
  "Erik", "Lierland D.", "Piesberg", "Piesberg Parliamentary University",
  "The Journal of Urban History", "Lin Kojui", "Kojui",
  // Chapter 6: Misunderstandings
  "Waang Saan",
  // Chapter 6: Lost at Once (personal name and Ursus expression)
  "Ivan", "Suka",
  // Chapter 6: Festering Scars (names, Arts, race, and Lungmen expressions)
  "Ah Chung", "Ah Yee", "Zongguan Bailei Zhengfa", "Lung", "puk gaai", "diu",
  "Black Cloak", "Black Cloaks",
  // Chapter 6: Who to Kill? (English name variants and Lungmen expressions)
  "Lin Yühsia", "Lin Gray", "Diu ah", "Sei puk gaai syu ah",
  // Chapter 6: Leave it Behind (personal names and unknown speaker variant)
  "Eno", "Sasha", "Yelena", "Lyudmila", "????",
  "Yeti Squad",
  "Nesti", "Alex",
  "Nine", "Only-1", "Yühsia",
  "Rat King",
  "Petrova", "Young", "Neidei", "neidei", "hou",
  "Ilia", "Sergei", "Truth and Justice", "leng noi", "Draco",
  "Na zdorovye",
  "Adam", "Mishka", "Wendigo",
  "Taihe",
  "Yeti #1",
  "Ah Ch'en",
  "Ch'en Hui-chieh",
  "Elders",
  "Ancients",
  // lore proper nouns (Originium/Sarkaz stay verbatim; Oripathy/Infected are
  // translated — see CURATED_TERMS)
  "Originium", "Sarkaz", "Chi Xiao",
  // placeholder / unknown speaker
  "???",
];

// EN class name (from CLASS_MAPPING in js/util.js) -> Spanish, plus role/common-noun
// labels the story uses as speaker names, plus lore common nouns.
const CURATED_TERMS = {
  "Chernobog District Hospital": "Hospital Distrital de Chernobog",
  "Waifish Child": "Niño frágil",
  "Unyielding Child": "Niño obstinado",
  "Sarkaz Messenger": "Mensajero Sarkaz",
  "Determined Reunion Caster": "Hechicero decidido de Reunion",
  "Talulah?": "¿Talulah?",
  "Sarkaz Mercenary Leader": "Líder mercenario Sarkaz",
  "Lake Valendan": "lago Valendan",
  "Battle of the Mill": "Batalla del Molino",
  "Speaker's Office": "Despacho del presidente",
  "Sarkaz Captive": "Prisionero Sarkaz",
  "Small Cautus": "Pequeña Cautus",
  "Mercenary": "Mercenario",
  "Sarkaz Warrior?": "¿Guerrero Sarkaz?",
  "Sarkaz Warrior": "Guerrero Sarkaz",
  "Disheveled Sarkaz Woman": "Mujer Sarkaz desaliñada",
  "Imperial Guard": "Guardia Imperial",
  "Infected Countermeasures Specialist": "Especialista en Contramedidas contra los Infectados",
  "Mr. Yeti #1": "Señor Yeti #1",
  "Receptionist": "Recepcionista",
  "Elderly Male Voice": "Voz de un anciano",
  // classes
  Guard: "Guardia",
  Supporter: "Soporte",
  Caster: "Hechicero",
  Sniper: "Francotirador",
  Defender: "Defensor",
  Vanguard: "Vanguardia",
  Specialist: "Especialista",
  Medic: "Médico",
  // generic speaker labels seen in the corpus
  Female: "Mujer",
  Male: "Hombre",
  Civilian: "Civil",
  Soldier: "Soldado",
  "Reunion Member": "Miembro de Reunion",
  "Reunion Member A": "Miembro de Reunion A",
  "Reunion Member B": "Miembro de Reunion B",
  "Reunion Troops": "Tropas de Reunion",
  "Reunion Soldier A": "Soldado de Reunion A",
  "Reunion Soldier B": "Soldado de Reunion B",
  "Reunion Blademaster": "Maestro de la espada de Reunion",
  "Old Huntsman": "Viejo cazador",
  "Notarial Hall": "Oficina Notarial",
  "Laterano Notarial Hall": "Oficina Notarial de Laterano",
  "Medic Operator": "Operadora médica",
  Device: "Dispositivo",
  "Black Flow": "Corriente Negra",
  "Rhodes Island Operator": "Operador de Rhodes Island",
  Pilot: "Piloto",
  "Yeti Squad Member": "Miembro del Yeti Squad",
  "Yeti Squad Member A": "Miembro del Yeti Squad A",
  "Yeti Squad Member B": "Miembro del Yeti Squad B",
  "Yeti Squad Member C": "Miembro del Yeti Squad C",
  "Yeti Squad Member D": "Miembro del Yeti Squad D",
  "Yeti Squad All Together": "Yeti Squad al unísono",
  Lungmenite: "Habitante de Lungmen",
  "Ursus Royal Guard": "Guardia Real de Ursus",
  "Big Daddy": "Papá Grande",
  "Frost Originium": "Originium gélido",
  "Great Rebellion": "Gran Rebelión",
  "Yeti Princess": "Princesa de los Yetis",
  "Wintry Death": "Muerte Invernal",
  "Radio Operator": "Operador de radio",
  "Phantom Crossbowman": "Ballestero Fantasma",
  "Special Inspection Unit": "Unidad Especial de Inspección",
  "L. G. D. Officer": "Oficial de la L. G. D.",
  "L. G. D. Operator": "Operador de la L. G. D.",
  "L. G. D. Captain": "Capitán de la L. G. D.",
  "L. G. D. Defender": "Defensor de la L. G. D.",
  Censor: "Censora",
  "The Great Rebellion": "La Gran Rebelión",
  "Originium Transciever Beta": "transceptor de Originium Beta",
  "Waang Saan Plaza": "plaza Waang Saan",
  "Waang Saan Tower": "torre Waang Saan",
  // Chapter 5 transformed troops; preserve the progressive label corruption.
  "Mephisto's Guard": "Guardia de Mephisto",
  "ReUni N MemBr": "MiEMbR d ReUni N",
  "ReUMmbr? N;E? OE": "MiReUn? B;R? OE",
  "Mephisto's hERd": "rEBaño de Mephisto",
  "Mephisto's HeRd": "ReBaño de Mephisto",
  "Mephisto's Herd": "Rebaño de Mephisto",
  Herd: "Rebaño",
  Informant: "Informante",
  "Ursus Captain": "Capitán de Ursus",
  "Ursus Guard": "Guardia de Ursus",
  "TV Host": "Presentador de TV",
  Child: "Niño",
  // lore common nouns (translate; the faction/place proper nouns stay in DNT)
  Catastrophe: "Catástrofe",
  Infected: "Infectado", // gender/number agreement is applied per-line by hand
  Oripathy: "Oripatía",
  Arts: "Artes",
  Originium: "Originium", // stays verbatim, but pin it so MT never drifts
};

async function main() {
  const res = await fetch(`${EN_BASE}/gamedata/excel/character_table.json`);
  const table = await res.json();
  const names = new Set();
  for (const v of Object.values(table)) {
    if (v?.name?.trim()) names.add(v.name.trim());
    if (v?.appellation?.trim()) names.add(v.appellation.trim());
  }
  for (const n of CURATED_DNT) names.add(n);

  // preserve hand-added terms/overrides from an existing glossary
  let existing = { terms: {}, overrides: {} };
  if (existsSync(OUT)) existing = JSON.parse(await readFile(OUT, "utf8"));

  const glossary = {
    _note:
      "Auto-seeded by tools/seed-glossary.mjs. doNotTranslate = proper nouns kept " +
      "verbatim; terms = fixed EN->ES translations. Edit `terms`/`overrides` and " +
      "re-run seed (they are preserved). `overrides` key: '<file>::<segId>'.",
    doNotTranslate: [...names].sort((a, b) => a.localeCompare(b)),
    terms: { ...CURATED_TERMS, ...(existing.terms || {}) },
    overrides: existing.overrides || {},
  };

  await writeFile(OUT, JSON.stringify(glossary, null, 2) + "\n", "utf8");
  console.log(
    `Wrote ${OUT}\n  doNotTranslate: ${glossary.doNotTranslate.length}\n` +
      `  terms: ${Object.keys(glossary.terms).length}`,
  );
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
