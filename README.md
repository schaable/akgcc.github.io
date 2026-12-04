# Unofficial Arknights Story Reader — Spanish Fan Translations

A static reader for AI-assisted Spanish fan translations of Arknights, forked
from [akgcc.github.io](https://github.com/akgcc/akgcc.github.io).

**[Classic reader](https://schaable.github.io/arknights/)** ·
**[Visual novel reader](https://schaable.github.io/arknights/vn/)**

## Running locally

No build step or backend. Serve the repository root over HTTP:

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000/> for the classic reader or
<http://localhost:8000/vn/> for the visual novel reader. Internet access is
required for remote game data and media.

## Readers

- **Classic:** reads Spanish scripts from `gamedata/es_ES/story/`, falling back
  to English for untranslated stories.
- **Visual novel:** plays all 153 translated scenes in Spanish and English,
  with saved progress per chapter or collection. Other stories link to the
  classic reader. See [vn/README.md](vn/README.md) for controls and development.
- **Translation review:** use the translation icon to compare a line or choice
  with its English original, and the comment icon to add a note or suggested
  correction. Notes are saved in the browser and shared between readers. Use
  the clipboard icon to export them or the eraser icon to clear them.

## Translation status

- **Main Story:** Prologue and Chapters 1–6 translated, including interludes.
- **Children of Ursus:** all seven stories translated.
- **Operational Intelligence:** all seven stories translated.
- **Darknights Memoir:** all 13 scenes translated.

## Translation tools

`tools/translate.mjs` uses `tools/glossary.es.json` and the translation memory
`tools/tm.es.json`, preserving script tags, IDs, and choice values.
Replace `NN` with the two-digit chapter number:

```bash
node tools/translate.mjs --scope=main_NN                     # dry-run
node tools/translate.mjs --scope=main_NN --export batch.json # missing segments
node tools/translate.mjs --scope=main_NN --apply             # write translations
```

For events and interludes outside the scope patterns, use `--keys` with the
exact story keys (comma-separated), such as
`--keys=activities/act9d0/level_act9d0_01_beg`.

`--apply` calls the translation API only for segments missing from the cache
and requires `ANTHROPIC_API_KEY` for those calls. It rejects incomplete
translations before writing a script.

## Credits and license

This is an unofficial, non-commercial fan project, unaffiliated with
Hypergryph/Yostar. Translations are AI-assisted and reviewed by the maintainer;
they are not official localizations. The [MIT license](LICENSE) covers the reader
software only. Arknights story content, its translations, and third-party assets
are not covered; rights to the original content remain with their owners.

Built on these projects and resources:

- [Aceship / AN-EN-Tags](https://github.com/Aceship/AN-EN-Tags)
- [ArknightsGameData](https://github.com/Kengxxiao/ArknightsGameData)
- [Font Awesome](https://github.com/FortAwesome/Font-Awesome)
- [Arkwaifu](https://arkwaifu.cc/)
- [arkdata](https://github.com/astral4/arkdata)
- [anime-face-detector](https://github.com/hysts/anime-face-detector)

Support the upstream reader's developer:
[GitHub Sponsors](https://github.com/sponsors/NeverDecaf) ·
[Ko-fi](https://ko-fi.com/NeverDecaf).
