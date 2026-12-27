// Writes WORDS.md, the table of every term in the six languages: npm run words
import fs from 'node:fs'
import path from 'node:path'
import { LANGUAGES, loadGlossary, root } from './lib.mjs'

const NAMES = { fr: 'French', es: 'Spanish', 'pt-BR': 'Brazilian Portuguese', hi: 'Hindi', ar: 'Arabic' }

export function wordsTable({ terms, short, translations }) {
  const rows = [
    ...[...terms].map(([slug, t]) => ({ en: t.term, link: `terms/${slug}.yaml`, of: l => translations[l].terms.get(slug)?.term })),
    ...short.map(e => ({ en: e.term, link: 'short-entries.yaml', of: l => translations[l].short.get(e.term)?.term })),
  ].sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }))
  return [
    '# Every term in six languages',
    '',
    'Made from the files in this repository by `npm run words`. Do not edit it by hand.',
    '',
    `| English | ${LANGUAGES.map(l => NAMES[l]).join(' | ')} |`,
    `| ${['English', ...LANGUAGES].map(() => '---').join(' | ')} |`,
    ...rows.map(r => `| [${r.en}](${r.link}) | ${LANGUAGES.map(l => r.of(l) ?? '').join(' | ')} |`),
    '',
  ].join('\n')
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, 'scripts', 'words.mjs')) {
  fs.writeFileSync(path.join(root, 'WORDS.md'), wordsTable(loadGlossary()))
}
